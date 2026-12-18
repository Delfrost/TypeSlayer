"""Bake the campaign's hand-pinned pixel art using Pillow, NumPy, SciPy and OpenCV."""

from argparse import ArgumentParser
from pathlib import Path
import json
import math

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import Delaunay

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'client/public/assets'
OUTPUT = ASSETS / 'actor-animations'

# Percentages of each sprite's visible bounds. Every limb is (root, joint, endpoint).
# Extra pins keep the blade, bow, shield or staff rigid around a grip.
RIGS = {
    'hound': dict(
        style='pounce', gait=(19, 5), head=(63, 49), body=(47, 42),
        legs=[[(25, 46), (18, 68), (12, 94)], [(77, 53), (84, 71), (90, 94)],
              [(34, 42), (31, 63), (37, 85)]],
        jaw=[(60, 76), (65, 79)], trim=[(44, 15), (21, 29), (76, 23)]),
    'swordsman': dict(
        style='sweep', gait=(21, 3.5), walk_sway=.65, head=(57, 29), body=(58, 52),
        legs=[[(47, 62), (33, 76), (23, 96)], [(65, 65), (77, 78), (88, 96)]],
        arms=[[(46, 38), (35, 45), (43, 46)], [(76, 37), (78, 49), (56, 51)]],
        prop=(0, [(4, 3), (13, 13), (30, 32), (25, 47), (49, 43), (53, 53)], [1])),
    'archer': dict(
        style='bow', gait=(22, 6), head=(47, 26), body=(51, 55),
        legs=[[(38, 67), (29, 80), (20, 96)], [(57, 66), (61, 80), (67, 97)]],
        arms=[[(31, 39), (40, 51), (49, 57)], [(59, 39), (66, 48), (58, 54)]],
        prop=(1, [(6, 75), (24, 66), (73, 45), (86, 24), (97, 20)], []),
        trim=[(25, 63), (38, 80), (74, 78)]),
    'hex': dict(
        style='cast', gait=(21, 6), head=(44, 32), body=(49, 59),
        legs=[[(40, 70), (33, 84), (26, 97)], [(57, 71), (61, 85), (65, 96)]],
        arms=[[(30, 45), (27, 57), (42, 59)], [(56, 41), (63, 47), (59, 39)]],
        prop=(1, [(7, 88), (30, 67), (77, 17), (89, 10), (94, 2), (97, 16)], []),
        trim=[(17, 64), (53, 82), (75, 81)], walk_trim=[(17, 64), (75, 81)]),
    'briar': dict(
        style='pounce', head=(55, 37), body=(51, 57),
        legs=[[(42, 64), (37, 79), (31, 94)], [(62, 65), (67, 81), (68, 96)]],
        arms=[[(28, 48), (21, 65), (16, 85)], [(77, 49), (84, 69), (86, 89)]],
        trim=[(12, 8), (32, 15), (71, 13), (91, 8), (55, 68)]),
    'ferryman': dict(
        style='cast', head=(55, 28), body=(56, 51), glide=True,
        legs=[[(49, 65), (47, 82), (43, 97)], [(61, 63), (65, 81), (70, 95)]],
        arms=[[(42, 36), (29, 42), (23, 29)], [(64, 34), (78, 47), (81, 40)]],
        prop=(0, [(23, 2), (19, 58), (14, 73), (3, 96), (17, 96)], []),
        trim=[(32, 69), (51, 94), (86, 84), (89, 32), (76, 32)]),
    'captain': dict(
        style='thrust', head=(50, 27), body=(53, 53),
        legs=[[(38, 57), (35, 76), (29, 96)], [(60, 57), (64, 78), (74, 96)]],
        arms=[[(33, 36), (26, 45), (16, 45)], [(68, 34), (76, 42), (80, 51)]],
        prop=(0, [(15, 2), (14, 22), (14, 73), (14, 98)], []),
        shield=[(65, 35), (95, 36), (95, 69), (85, 91), (77, 83)]),
    'king': dict(
        style='cast', head=(55, 20), body=(55, 51), glide=True,
        legs=[[(47, 61), (42, 81), (29, 97)], [(62, 62), (68, 82), (74, 97)]],
        arms=[[(41, 34), (33, 54), (33, 66)], [(67, 39), (75, 55), (78, 68)]],
        trim=[(55, 3), (9, 90), (42, 87), (58, 96), (93, 92)]),
    'warden': dict(
        style='bow', head=(49, 21), body=(51, 56),
        legs=[[(42, 64), (40, 80), (36, 97)], [(57, 63), (56, 81), (63, 96)]],
        arms=[[(35, 36), (32, 52), (47, 48)], [(60, 36), (71, 44), (87, 41)]],
        prop=(1, [(78, 2), (89, 18), (96, 24), (97, 57), (87, 78), (81, 93)], []),
        trim=[(15, 51), (9, 77), (22, 92), (30, 67)]),
    'foundry': dict(
        style='slam', head=(57, 25), body=(57, 53),
        legs=[[(44, 65), (35, 78), (29, 96)], [(70, 65), (77, 80), (87, 96)]],
        arms=[[(36, 34), (30, 48), (39, 55)], [(80, 36), (82, 48), (70, 58)]],
        prop=(0, [(13, 38), (23, 42), (17, 49), (12, 64), (6, 70), (19, 72), (95, 60)], [1]),
        trim=[(51, 76), (64, 79)])
}

CLIPS = dict(idle=8, walk=12, attack=17, cast=17, hit=5, fall=8)
CONTACT = 8
COLS = 8


def swing(points, center, offset, angle):
    c, s = math.cos(angle), math.sin(angle)
    rotation = np.array([[c, s], [-s, c]])
    return (points - center) @ rotation + center + offset


def bend(original, root, end):
    """Solve a two-bone limb toward the endpoint while preserving both segment lengths."""
    a, b, c = original
    upper, lower = np.linalg.norm(b - a), np.linalg.norm(c - b)
    axis = end - root
    distance = np.linalg.norm(axis)
    axis = axis / distance if distance > .00001 else (c - a) / np.linalg.norm(c - a)
    reach = np.clip(distance, abs(upper - lower) + .01, upper + lower - .01)
    root = end - axis * reach
    along = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach)
    height = math.sqrt(max(0, upper ** 2 - along ** 2))
    normal = np.array([-axis[1], axis[0]])
    side = 1 if np.dot(b - a, [-((c - a)[1]), (c - a)[0]]) >= 0 else -1
    return np.array([root, root + axis * along + normal * height * side, end])


def sample(keys, index):
    for (start, a), (stop, b) in zip(keys, keys[1:]):
        if start <= index <= stop:
            u = (index - start) / (stop - start)
            u = u * u * (3 - 2 * u)
            return a + (b - a) * u
    return keys[-1][1]


def step_offset(stride, height, t, side):
    # During stance the foot cancels the actor's travel along the road.
    stance = .60
    if t < stance:
        return [0, stride * (stance / 2 - t)]
    swing = (t - stance) / (1 - stance)
    lift = math.sin(math.pi * swing)
    return [side * 2 * lift, stride * stance * (swing - .5) - height * lift]


def pose(rig, clip, frame):
    gait = 2 * math.pi * frame / CLIPS[clip]
    lean = weight = lift = effort = angle = 0
    style = 'cast' if clip == 'cast' and rig.get('style') in ('slam', 'bow') else rig['style']
    if clip == 'idle':
        lift = 1.45 * math.sin(gait) ** 2
        lean = math.sin(gait) * .8
    elif clip == 'walk':
        lift = 2.1 * math.cos(2 * gait)
        lean = math.sin(gait) * 2.2
        weight = 2.6
        if 'gait' in rig:
            sway = rig.get('walk_sway', 1)
            lift *= 1.55 * sway
            lean *= 1.65 * sway
    elif clip in ('attack', 'cast'):
        # Draw back, commit, hold the release for a frame, then settle.
        effort = sample([(0, 0), (5, -.78), (6, -1), (8, 1), (9, 1), (12, .36), (16, 0)], frame)
        lift = max(-effort, 0) * (5 if style == 'slam' else 2.1)
        weight = max(effort, 0) * (8 if style in ('slam', 'pounce') else 4.2)
        lean = effort * (4 if style in ('sweep', 'thrust') else 2)
        angle = effort * {'sweep': -.42, 'slam': -.41, 'thrust': -.20, 'cast': .17, 'bow': -.09, 'pounce': 0}[style]
    elif clip == 'hit':
        effort = -sample([(0, 1), (1, .85), (4, 0)], frame)
        lean, weight, angle = effort * 4, 2.5 * -effort, effort * .10
    elif clip == 'fall':
        effort = sample([(0, 0), (1, .18), (4, .8), (7, 1)], frame)
        lean, weight, angle = effort * -13, effort * 24, effort * .15
    return style, lean, weight, lift, effort, angle


def controls(rig, box, clip, frame):
    style, lean, weight, lift, effort, angle = pose(rig, clip, frame)
    origin = np.array(box[:2], dtype=float)
    size = np.array(box[2:], dtype=float) - origin
    # Resolve joints in pixels, since the reference square may contain a narrow sprite.
    xy = lambda coords: origin + np.asarray(coords, dtype=float) * size / 100
    delta = lambda x, y: np.array([x, y]) * size[1] / 100
    source, target = [], []
    gait = rig.get('gait') if clip == 'walk' else None

    def pins(before, after):
        source.extend(np.atleast_2d(before))
        target.extend(np.atleast_2d(after))

    head = xy(rig['head'])
    body = xy(rig['body'])
    head_shift = delta(lean * 1.15, weight - lift + (2 * effort if style == 'pounce' else 0))
    head_points = head + np.array([[-6, -3], [0, 0], [6, 2]]) * size[1] / 100
    pins(head_points, swing(head_points, head, head_shift, lean * .024))
    for coord in rig.get('jaw', []):
        point = xy(coord)
        pins(point, point + head_shift + delta(effort, max(effort, 0) * 5.5))
    torso = delta(lean * .48, weight * .72 - lift * .4)
    if gait:
        torso = delta(lean * .68, weight - lift)
    pins(body, body + torso)

    for i, leg in enumerate(rig['legs']):
        rest = xy(leg)
        # The visible hind paw and the opposite front paw land together.
        offset = .5 if i in (1, 2) else 0
        t = (frame / CLIPS[clip] + offset) % 1
        phase = 2 * math.pi * t
        root = rest[0] + delta(lean * .35, weight * .58 - lift * .3)
        foot = rest[-1].copy()
        if clip == 'walk':
            if gait:
                foot += step_offset(*gait, t, -1 if i == 0 else 1)
            elif rig.get('glide'):
                foot += delta(math.sin(phase) * 1.7, math.sin(phase) * 1.3)
            else:
                # The loaded foot moves back under the advancing body; the swing lifts and resets it.
                front = 7 if rig['style'] == 'pounce' else 6
                stride = front * ((1 - 2 * t / .58) if t < .58 else (-1 + 2 * (t - .58) / .42))
                up = 0 if t < .58 else 4.2 * math.sin(math.pi * (t - .58) / .42)
                foot += delta(math.sin(phase) * 1.5, stride - up)
        elif clip == 'fall':
            foot += delta((-5 if i == 0 else 3) * effort, 0)
        pins(rest, bend(rest, root, foot))
        # Give the shoe a second planted pin so it does not pivot around a single pixel.
        sole = delta((-3.5 if i % 2 == 0 else 3.5), .8)
        pins(rest[-1] + sole, target[-1] + sole)

    arms = [xy(arm) for arm in rig.get('arms', [])]
    shoulders = [arm[0] + (torso if gait else delta(lean * .8, weight - lift * .75)) for arm in arms]
    grips = [arm[-1] + (torso if gait else delta(lean, weight - lift)) for arm in arms]
    if clip in ('attack', 'cast'):
        for i, grip in enumerate(grips):
            sign = -1 if i == 0 else 1
            if style == 'bow':
                grip += delta((-5 if i == 0 else 3) * -effort, -2.2 * -effort)
            elif style == 'pounce':
                grip += delta(sign * (3 + i) * abs(effort), 7 * effort)
            else:
                grip += delta(sign * 3 * effort, {'slam': 12, 'cast': -8, 'thrust': 5, 'sweep': 8}[style] * effort)

    prop = rig.get('prop')
    if prop:
        hand, points, coupled = prop
        center = arms[hand][-1]
        shift = grips[hand] - center
        for i in coupled:
            grips[i] = swing(arms[i][-1:], center, shift, angle)[0]
        points = xy(points)
        pins(points, swing(points, center, shift, angle))

    for arm, shoulder, grip in zip(arms, shoulders, grips):
        pins(arm, bend(arm, shoulder, grip))

    if rig.get('shield'):
        shield = xy(rig['shield'])
        pins(shield, swing(shield, arms[1][-1], grips[1] - arms[1][-1], -.35 * angle))

    trim = rig.get('trim', [])
    for i, coord in enumerate(rig.get('walk_trim', trim) if gait else trim):
        point = xy(coord)
        sway = math.sin(2 * math.pi * frame / CLIPS[clip] - i * .45) if clip in ('idle', 'walk') else effort
        pins(point, point + delta(lean + 1.7 * sway, weight * .6 - lift + 1.6 * sway))
    return np.asarray(source), np.asarray(target)


def warp(sprite, mesh, source, posed):
    rgba = np.array(sprite)
    h, w = rgba.shape[:2]
    result = np.zeros_like(rgba)
    for ids in mesh.simplices:
        triangle = posed[ids].astype(np.float32)
        left, top, width, height = cv2.boundingRect(triangle)
        if width <= 0 or height <= 0:
            continue
        mapping = cv2.getAffineTransform(source[ids].astype(np.float32), (triangle - [left, top]).astype(np.float32))
        patch = cv2.warpAffine(rgba, mapping, (width, height), flags=cv2.INTER_NEAREST)
        mask = np.zeros((height, width), dtype=np.uint8)
        cv2.fillConvexPoly(mask, np.rint((triangle - [left, top]) * 256).astype(np.int32), 255, shift=8)
        tile = result[top:min(top + height, h), left:min(left + width, w)]
        tile[mask[:tile.shape[0], :tile.shape[1]] > 0] = patch[:tile.shape[0], :tile.shape[1]][mask[:tile.shape[0], :tile.shape[1]] > 0]
    return Image.fromarray(result)


def area(points):
    a, b, c = points.transpose(1, 0, 2)
    return (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])


def make_mesh(rig, box, edge, clip):
    pins, _ = controls(rig, box, clip, 0)
    rest = np.concatenate([pins, edge])
    assert len(np.unique(rest, axis=0)) == len(rest)
    mesh = Delaunay(rest)
    rest_area = area(rest[mesh.simplices])
    assert np.min(abs(rest_area)) > 1e-8
    return rest, mesh, rest_area


def bake(name, rig, boss, review):
    path = ASSETS / ('foundry/sentinel.png' if name == 'foundry' else f'campaign/{name}.png')
    original = Image.open(path).convert('RGBA')
    visible = original.getchannel('A').point(lambda value: 255 if value >= 40 else 0).getbbox()
    art = original.crop(visible)
    art.thumbnail((158, 148) if boss else (66, 66), Image.Resampling.NEAREST)
    width, height = (208, 196) if boss else (100, 94)
    x, y = (width - art.width) // 2, (height - art.height) // 2
    blank = Image.new('RGBA', (width, height))
    blank.paste(art, (x, y))
    box = (x, y, x + art.width - 1, y + art.height - 1)
    edge = np.array([[0, 0], [width / 2, 0], [width - 1, 0], [width - 1, height / 2],
                     [width - 1, height - 1], [width / 2, height - 1], [0, height - 1], [0, height / 2]])
    bind = make_mesh(rig, box, edge, 'idle')
    frames = []
    starts = {}
    smallest = 1.
    pins_at_contact = []
    for clip, count in CLIPS.items():
        if clip == 'cast' and rig['style'] not in ('slam', 'bow'):
            starts[clip] = starts['attack']
            continue
        starts[clip] = [len(frames), count]
        rest, mesh, rest_area = make_mesh(rig, box, edge, 'walk') if clip == 'walk' and 'walk_trim' in rig else bind
        gait = rig.get('gait') if clip == 'walk' else None
        foot_y = []
        for frame in range(count):
            _, moved = controls(rig, box, clip, frame)
            pose_points = np.concatenate([moved, edge])
            # A fold reverses a triangle and tears the silhouette. Limit the pose before rasterizing.
            intensity = 1.
            while np.min(area(pose_points[mesh.simplices]) / rest_area) < .13:
                intensity *= .85
                pose_points = rest + intensity * (np.concatenate([moved, edge]) - rest)
            smallest = min(smallest, intensity)
            if gait:
                first_foot = 6 + len(rig.get('jaw', []))
                foot_y.append(pose_points[first_foot:first_foot + 4 * len(rig['legs']):4, 1])
            if clip == 'attack' and frame == CONTACT:
                pins_at_contact = pose_points
            image = warp(blank, mesh, rest, pose_points) if np.max(abs(rest - pose_points)) > .001 else blank
            if clip == 'fall':
                image = image.rotate(-12 * (frame / (count - 1)) ** 1.4, center=(width / 2, box[3]))
            frames.append(image)
        if gait:
            assert np.all(np.ptp(foot_y, axis=0) >= .45 * gait[0]), f'{name}: walk cycle lost its stride'
    assert all(frame.getbbox() and frame.getbbox()[0] > 0 and frame.getbbox()[2] < width
               and frame.getbbox()[1] > 0 and frame.getbbox()[3] < height for frame in frames), name
    for first, length in starts.values():
        assert len({frame.tobytes() for frame in frames[first:first + length]}) > 1, name
    atlas = Image.new('RGBA', (width * COLS, height * math.ceil(len(frames) / COLS)))
    for i, frame in enumerate(frames):
        atlas.paste(frame, ((i % COLS) * width, (i // COLS) * height))
    assert max(atlas.size) <= 2048
    atlas.save(OUTPUT / f'{name}.webp', lossless=True, method=4)
    if review:
        preview = Image.new('RGB', (width * len(frames[:12]), height * len(starts)), '#202936')
        note = ImageDraw.Draw(preview)
        for row, (clip, (start, count)) in enumerate(starts.items()):
            for column, idx in enumerate(np.rint(np.linspace(0, count - 1, min(count, 12))).astype(int)):
                frame = frames[start + idx]
                pos = (width * column, height * row)
                preview.paste(frame, pos, frame)
                note.text((pos[0] + 4, pos[1] + 4), f'{clip} {idx:02}', fill='#abbdce')
        preview.save(review / f'{name}-poses.png')
        attack = starts['attack'][0]
        preview_frames = frames[starts['walk'][0]:attack] + frames[attack:attack + CLIPS['attack']]
        colored = [Image.alpha_composite(Image.new('RGBA', frame.size, '#202936'), frame).convert('RGB') for frame in preview_frames]
        colored[0].save(review / f'{name}.gif', save_all=True, append_images=colored[1:], duration=78, loop=0, disposal=2)
    print(f'{name}: {len(frames)} frames, smallest safe pose {smallest:.2f}')
    info = dict(width=width, height=height, originY=(y + art.height * (.65 if boss else .5)) / height,
                stride=(34 if boss else rig['gait'][0]), clips=starts)
    if rig['style'] == 'bow':
        hand = pins_at_contact[3 + 1 + len(rig['legs']) * 4 + len(rig['prop'][1]) + 5]
        info['release'] = [round(hand[0] - width / 2, 2), round(hand[1] - info['originY'] * height, 2)]
    return info


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--review', type=Path, help='Save pose grids and animation previews in this directory')
    args = parser.parse_args()
    if args.review:
        args.review.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    metadata = {name: bake(name, rig, i >= 4, args.review) for i, (name, rig) in enumerate(RIGS.items())}
    manifest = dict(contact=CONTACT, actors=metadata)
    (ROOT / 'client/src/game/actor-animations.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
