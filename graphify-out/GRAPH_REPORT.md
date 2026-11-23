# Graph Report - TypeSlayer  (2026-11-12)

## Corpus Check
- 361 files · ~499,752 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 7, (none) 4, .example 2)

## Summary
- 3238 nodes · 12041 edges · 166 communities (151 shown, 15 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 226 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `71a7b5e7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- client/package.json
- PlayScene
- .create
- routes/auth.js
- App.jsx
- server/package.json
- server.js
- TestScene
- MenuScene
- deps/package.json
- fit
- WHITE
- sparkle
- smooth
- band
- ease
- TAU
- rig.js
- resurrection.js
- freeze.js
- fxlib.mjs
- Painter
- stunned.js
- core/index.js
- luma
- flying-skull.js
- act.js
- smite.js
- Catalog
- noise
- math.js
- gallery.yml
- lerp
- disintegrate.js
- index.mjs
- spin-slash.js
- projectiles/_lib.js
- READY
- meteor.js
- double-slash.js
- heavy-cleave.js
- app.js
- chain-lightning.js
- main.js
- cycle
- sim.js
- clamp
- rocket.js
- status/_lib.js
- storm.js
- pickups/_lib.js
- force-field.js
- fire/_lib.js
- clip
- grasping-hands.js
- lightning/_lib.js
- teleporter-pad.js
- fog.js
- haste.js
- mix
- rand
- jetpack.js
- snake.js
- Grid
- black-hole.js
- TypeSlayer Backend API
- pixelfx/package.json
- magic-circle-cast.js
- electrified.js
- potion.js
- key-glint.js
- montage.mjs
- slime.js
- fireball.js
- crystal-shard.js
- loot-beam.js
- energy-core.js
- Writing an effect
- rng
- tileNoise
- wrap
- chest-open.js
- dark-explosion.js
- splash.js
- portal.js
- fx/index.js
- lightning-strike.js
- gem-spin.js
- rage.js
- arcane/_lib.js
- laser-grid.js
- jellyfish.js
- campfire.js
- fire-ring.js
- tesla-coil.js
- water-orb.js
- aurora.js
- bird.js
- eyeball.js
- storm-cloud.js
- scanner.js
- rain-splash.js
- weather/_lib.js
- snow.js
- FxManager
- painter.js
- plasma-explosion.js
- void-orb.js
- spawn-portal.js
- blizzard.js
- falling-leaves.js
- spell-charge.js
- brazier.js
- hex-sigil.js
- soul-drain.js
- bleeding.js
- fountain.js
- rain.js
- User.js
- games.js
- rune-circle.js
- bat.js
- pistol-shots.js
- charge-up.js
- spark-arc.js
- leaf-storm.js
- poison-cloud.js
- power-star.js
- glitch.js
- curse.js
- frozen.js
- slowed.js
- bubbles.js
- arcane-orb.js
- fish-school.js
- shift
- ice-crystal.js
- ground-pound.js
- Layer
- necro-skulls.js
- drip.js
- ripples.js
- GameSession.js
- loopNoise
- Plume
- hotFirst
- meteor-call.js
- toxic-puddle.js
- homing-missile.js
- fireflies.js
- fireball-throw.js
- rocket-launcher.js
- Gas
- scripts
- spear-sweep.js
- whip-crack.js
- lightning-call.js
- Particles
- life-steal.js
- WATER
- TypeSlayer ⚔️
- TypeSlayer beta readiness
- scripts
- client/README.md
- fonts/NOTICE.md

## God Nodes (most connected - your core abstractions)
1. `fit()` - 533 edges
2. `clamp()` - 496 edges
3. `smooth()` - 318 edges
4. `mix()` - 292 edges
5. `Rng` - 289 edges
6. `rand()` - 284 edges
7. `Particles` - 245 edges
8. `WHITE` - 224 edges
9. `Lights` - 221 edges
10. `TAU` - 219 edges

## Surprising Connections (you probably didn't know these)
- `2. Put it in the game` --references--> `createFx()`  [INFERRED]
  .agents/skills/pixelfx/SKILL.md → pixelfx/src/core/fx.js
- `3. Make a new one` --references--> `tileNoise()`  [INFERRED]
  .agents/skills/pixelfx/SKILL.md → pixelfx/src/core/math.js
- `3. Make a new one` --references--> `tileFbm()`  [INFERRED]
  .agents/skills/pixelfx/SKILL.md → pixelfx/src/core/math.js
- `3. Make a new one` --references--> `cycle()`  [INFERRED]
  .agents/skills/pixelfx/SKILL.md → pixelfx/src/core/particles.js
- `3. Make a new one` --references--> `Bits`  [INFERRED]
  .agents/skills/pixelfx/SKILL.md → pixelfx/src/core/sim.js

## Import Cycles
- None detected.

## Communities (166 total, 15 thin omitted)

### Community 0 - "client/package.json"
Cohesion: 0.07
Nodes (34): dependencies, axios@^1.11.0, phaser@^3.70.0, react@^18.2.0, react-dom@^18.2.0, description, devDependencies, eslint@^8.45.0 (+26 more)

### Community 3 - "routes/auth.js"
Cohesion: 0.13
Nodes (13): generateToken(), Joi, validateGameSession(), validateLogin(), validateProfileUpdate(), validateRegistration(), authLimiter, express (+5 more)

### Community 4 - "App.jsx"
Cohesion: 0.15
Nodes (14): App(), Game, LoginForm(), RegisterForm(), Game(), Leaderboard(), Navbar(), AuthContext (+6 more)

### Community 5 - "server/package.json"
Cohesion: 0.11
Nodes (22): cors, dotenv, express-rate-limit, helmet, joi, jsonwebtoken, author, dependencies (+14 more)

### Community 6 - "server.js"
Cohesion: 0.14
Nodes (9): allowedOrigins, app, clientDist, clientPublic, cors, express, fs, helmet (+1 more)

### Community 10 - "fit"
Cohesion: 0.04
Nodes (85): fit(), Rng, flare(), Lights, P, Particles, act, create() (+77 more)

### Community 11 - "WHITE"
Cohesion: 0.09
Nodes (56): hex(), PAL, WHITE, fbm(), create(), meta, ASH, create() (+48 more)

### Community 12 - "sparkle"
Cohesion: 0.07
Nodes (54): scale(), seg(), sparkle(), ring(), create(), INK, meta, create() (+46 more)

### Community 13 - "smooth"
Cohesion: 0.05
Nodes (51): smooth(), Bits, act, create(), lock(), ribbon(), GATHER, KICK (+43 more)

### Community 14 - "band"
Cohesion: 0.10
Nodes (50): rgb(), band(), PF, create(), drawBarrel(), meta, BLASTS, create() (+42 more)

### Community 15 - "ease"
Cohesion: 0.07
Nodes (39): ease, create(), meta, wisp(), meta, create(), meta, create() (+31 more)

### Community 16 - "TAU"
Cohesion: 0.09
Nodes (40): TAU, B, create(), meta, create(), meta, create(), KEYS (+32 more)

### Community 17 - "rig.js"
Cohesion: 0.09
Nodes (49): add(), along(), boneFrame(), CACHE, clamp01(), Col, CORE, cross() (+41 more)

### Community 18 - "resurrection.js"
Cohesion: 0.06
Nodes (47): act, draw(), drawBack(), halfW(), landings(), LANDS, meta, OPEN (+39 more)

### Community 19 - "freeze.js"
Cohesion: 0.07
Nodes (38): GRAVITY, act, CLIMB, CORE, create(), FACETS, FEAR, floorFrost() (+30 more)

### Community 20 - "fxlib.mjs"
Cohesion: 0.08
Nodes (42): actSpan(), actTiming(), actorAlphaOf(), drawActor(), rasterText(), composite(), backdrop(), args (+34 more)

### Community 21 - "Painter"
Cohesion: 0.12
Nodes (3): call(), Painter, Clipped

### Community 22 - "stunned.js"
Cohesion: 0.08
Nodes (39): act, draw(), drawBack(), HEART5, HEART7, hearts(), meta, SWOON (+31 more)

### Community 23 - "core/index.js"
Cohesion: 0.07
Nodes (33): Acts, acting., DUMMY_PAL, HERO, HERO2, HERO_PAL, MASKS, PIXELS (+25 more)

### Community 24 - "luma"
Cohesion: 0.12
Nodes (33): luma(), SPOTS, act, draw(), drawBack(), HUNCH, meta, reach() (+25 more)

### Community 25 - "flying-skull.js"
Cohesion: 0.12
Nodes (34): at(), browY(), burst(), CRACK, crown(), draw(), drawBack(), flick() (+26 more)

### Community 26 - "act.js"
Cohesion: 0.10
Nodes (28): sheet(), actBounds(), carry(), createAct(), DUMMY, DUST, eases, isHeld() (+20 more)

### Community 27 - "smite.js"
Cohesion: 0.08
Nodes (25): create(), meta, act, create(), bloom(), hoop(), petal(), riders() (+17 more)

### Community 28 - "Catalog"
Cohesion: 0.06
Nodes (31): arcane, Catalog, critters, explosions, fire, holy, ice, impacts (+23 more)

### Community 29 - "noise"
Cohesion: 0.12
Nodes (23): noise(), noise2(), tongue(), tongue(), bands(), create(), column(), foamHead() (+15 more)

### Community 30 - "math.js"
Cohesion: 0.08
Nodes (26): BLACK, blend(), blue(), green(), INK, PATCH, red(), toHex() (+18 more)

### Community 31 - "gallery.yml"
Cohesion: 0.07
Nodes (29): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+21 more)

### Community 32 - "lerp"
Cohesion: 0.13
Nodes (27): lerp(), draw(), drawBack(), DUST, EYE, FLY, fly(), frog() (+19 more)

### Community 33 - "disintegrate.js"
Cohesion: 0.10
Nodes (20): act, AGONY, create(), meta, act, CHAR, create(), meta (+12 more)

### Community 34 - "index.mjs"
Cohesion: 0.08
Nodes (21): body, css, font, G, html, OUT, PAGE, ids (+13 more)

### Community 35 - "spin-slash.js"
Cohesion: 0.13
Nodes (26): act, create(), HIGH, meta, READY_, glowAlong(), onSwing(), swing() (+18 more)

### Community 36 - "projectiles/_lib.js"
Cohesion: 0.17
Nodes (18): create(), meta, blur(), casing(), cloud(), drawCasing(), flash(), flashShape() (+10 more)

### Community 37 - "READY"
Cohesion: 0.09
Nodes (24): READY, act, crescent(), CUT, DOWN, drawSlash(), GUARD, meta (+16 more)

### Community 38 - "meteor.js"
Cohesion: 0.10
Nodes (19): Blazes, create(), cracksDraw(), meta, OUTLINE, SOOT, stone(), WARM (+11 more)

### Community 39 - "double-slash.js"
Cohesion: 0.11
Nodes (23): act, BASE, create(), CUTS, meta, act, create(), cut() (+15 more)

### Community 40 - "heavy-cleave.js"
Cohesion: 0.14
Nodes (25): act, create(), head(), HOT, meta, REST_, SLAM, SOOT (+17 more)

### Community 41 - "app.js"
Cohesion: 0.13
Nodes (16): actFacts(), btn(), build(), chips(), code(), el(), FX, isScreen() (+8 more)

### Community 42 - "chain-lightning.js"
Cohesion: 0.10
Nodes (23): act, AIM, ASH, BACK, create(), HAND, HOPS, level() (+15 more)

### Community 43 - "main.js"
Cohesion: 0.12
Nodes (8): Enemy, SPEED_BY_KEY, levelData, allyTypes, allyWords, config, enemyTypes, phaser

### Community 44 - "cycle"
Cohesion: 0.17
Nodes (21): cycle(), act, apart(), draw(), meta, PRAY, axis(), body() (+13 more)

### Community 45 - "sim.js"
Cohesion: 0.09
Nodes (19): CROSS, crystal(), DIAG, FIRE_RAMP, HOT, SMOKE_RAMP, SOFT, act (+11 more)

### Community 46 - "clamp"
Cohesion: 0.13
Nodes (18): clamp(), face(), hand(), burst(), create(), meta, spikes(), act (+10 more)

### Community 47 - "rocket.js"
Cohesion: 0.17
Nodes (18): draw(), meta, SLUG, draw(), meta, draw(), meta, beat() (+10 more)

### Community 48 - "status/_lib.js"
Cohesion: 0.17
Nodes (19): A_, act, actorAlpha(), B_, draw(), drawBack(), flare(), meta (+11 more)

### Community 49 - "storm.js"
Cohesion: 0.19
Nodes (22): splash(), tree(), blink(), bolt(), channel(), crawler(), draw(), drawBack() (+14 more)

### Community 50 - "pickups/_lib.js"
Cohesion: 0.13
Nodes (15): ramp(), RAMP, beat(), draw(), drawBack(), INK, L, meta (+7 more)

### Community 51 - "force-field.js"
Cohesion: 0.14
Nodes (20): act, CA, cell(), crackCache, cracks(), draw(), drawBack(), drawFoot() (+12 more)

### Community 52 - "fire/_lib.js"
Cohesion: 0.19
Nodes (18): draw(), meta, NL, SMOKE1, draw(), flow(), meta, NL (+10 more)

### Community 53 - "clip"
Cohesion: 0.18
Nodes (19): at(), AX, AY, draw(), drawBack(), lightAt(), meta, motes() (+11 more)

### Community 54 - "grasping-hands.js"
Cohesion: 0.13
Nodes (11): arm(), create(), drawHand(), gripOf(), meta, Drops, floorPool(), VOID (+3 more)

### Community 55 - "lightning/_lib.js"
Cohesion: 0.18
Nodes (18): create(), crackle(), CROSS, flush(), frameRng(), GRID, HIT, mark() (+10 more)

### Community 56 - "teleporter-pad.js"
Cohesion: 0.13
Nodes (16): draw(), EDGES, FACES, GLITCHES, meta, VERTS, move(), since() (+8 more)

### Community 57 - "fog.js"
Cohesion: 0.17
Nodes (19): bank(), BANKS, BR, draw(), drawBack(), meta, P1, P2 (+11 more)

### Community 58 - "haste.js"
Cohesion: 0.12
Nodes (17): 1. Look for an existing effect first, 2. Put it in the game, 3. Make a new one, 4. Native code instead of JS, Before anything, pixelfx, act, draw() (+9 more)

### Community 59 - "mix"
Cohesion: 0.18
Nodes (17): mix(), CALM, candle(), dish(), draw(), DRIP, meta, NL (+9 more)

### Community 60 - "rand"
Cohesion: 0.20
Nodes (18): rand(), root(), thorn(), speedLines(), starburst(), rays(), STRANDS, blossoms() (+10 more)

### Community 61 - "jetpack.js"
Cohesion: 0.20
Nodes (10): setup(), ghosts(), cache, draw(), ghosts(), meta, pack(), Ghosts (+2 more)

### Community 62 - "snake.js"
Cohesion: 0.15
Nodes (14): rampAt(), Swarm, bob(), draw(), drawBack(), DUST, GRID, lift() (+6 more)

### Community 64 - "black-hole.js"
Cohesion: 0.16
Nodes (17): BANDS, BAYER, CT, disk(), draw(), drawBack(), hole(), ICE (+9 more)

### Community 65 - "TypeSlayer Backend API"
Cohesion: 0.11
Nodes (18): API Endpoints, Authentication (`/api/auth`), Database Schema, Development, Environment Variables, Features, Game Integration, Game Sessions (`/api/games`) (+10 more)

### Community 66 - "pixelfx/package.json"
Cohesion: 0.12
Nodes (17): description, devDependencies, esbuild@^0.25.10, engines, node, exports, ./core/*, ./fx/* (+9 more)

### Community 67 - "magic-circle-cast.js"
Cohesion: 0.16
Nodes (17): circle(), planeLine(), runes(), fromFront(), INNER, innerAt(), level(), meta (+9 more)

### Community 68 - "electrified.js"
Cohesion: 0.17
Nodes (16): at(), draw(), meta, act, draw(), drawBack(), edgeOf(), edges (+8 more)

### Community 69 - "potion.js"
Cohesion: 0.16
Nodes (16): pool(), CORK, draw(), drawBack(), flask(), GLASS, INK, L (+8 more)

### Community 70 - "key-glint.js"
Cohesion: 0.22
Nodes (15): fly(), flyV(), draw(), drawBack(), gust(), meta, puff(), draw() (+7 more)

### Community 71 - "montage.mjs"
Cohesion: 0.15
Nodes (13): categories, chunk(), CRC, crc32(), encodePNG(), args, buf, cellPlace (+5 more)

### Community 72 - "slime.js"
Cohesion: 0.26
Nodes (16): curve(), spring(), toss(), body(), bubbleIn(), draw(), drawBack(), DRIPS (+8 more)

### Community 73 - "fireball.js"
Cohesion: 0.18
Nodes (15): COOL_LAYERS, draw(), JET, meta, NL, SMOKE1, BODY, CORONA (+7 more)

### Community 74 - "crystal-shard.js"
Cohesion: 0.22
Nodes (16): climb(), CRACKS, cracks(), draw(), drawBack(), L, meta, pose() (+8 more)

### Community 75 - "loot-beam.js"
Cohesion: 0.21
Nodes (16): glint(), axis(), column(), draw(), drawBack(), GOLD, INK, L (+8 more)

### Community 76 - "energy-core.js"
Cohesion: 0.21
Nodes (16): barDraw(), BARS, BEATS, cache, core(), draw(), drawBack(), env() (+8 more)

### Community 77 - "Writing an effect"
Cohesion: 0.12
Nodes (15): Painter API, The bar, The contract, The method, The toolkit (`src/core/sim.js`, from Sprite Fusion's code), Two kinds of effect, Writing an effect, 1. Look for an existing effect first (+7 more)

### Community 78 - "rng"
Cohesion: 0.29
Nodes (14): rng(), burst(), stream(), bands(), blob(), body(), crown(), debris() (+6 more)

### Community 79 - "tileNoise"
Cohesion: 0.28
Nodes (15): tileNoise(), curl(), draw(), drawBack(), foam(), halfW(), meta, mist() (+7 more)

### Community 80 - "wrap"
Cohesion: 0.21
Nodes (15): wrap(), at(), BURSTS, butterfly(), draw(), edgeDist(), flapping(), fold() (+7 more)

### Community 81 - "chest-open.js"
Cohesion: 0.17
Nodes (15): GEMS, IL, IRON, L, lidRows(), meta, paintChest(), paintFront() (+7 more)

### Community 82 - "dark-explosion.js"
Cohesion: 0.22
Nodes (13): create(), release(), floorRing(), meta, SMOKE, sphere(), annulus(), attract() (+5 more)

### Community 83 - "splash.js"
Cohesion: 0.19
Nodes (10): Mist, pebble(), create(), crown(), jet(), foot(), height(), jetH() (+2 more)

### Community 84 - "portal.js"
Cohesion: 0.27
Nodes (14): mote(), streak(), tone(), draw(), drawBack(), floor(), infall(), meta (+6 more)

### Community 85 - "fx/index.js"
Cohesion: 0.14
Nodes (12): effects, act, AIM, create, DRAWN, LOOSED, meta, REST_ (+4 more)

### Community 86 - "lightning-strike.js"
Cohesion: 0.18
Nodes (14): bend(), trace(), ASH, cracks(), create(), DUST, FLICK, keep() (+6 more)

### Community 87 - "gem-spin.js"
Cohesion: 0.18
Nodes (13): draw(), drawBack(), L, meta, draw(), drawBack(), GEM, L (+5 more)

### Community 88 - "rage.js"
Cohesion: 0.23
Nodes (14): act, actorAlpha(), beat(), CRACKS, cracks(), draw(), drawBack(), MARK (+6 more)

### Community 89 - "arcane/_lib.js"
Cohesion: 0.20
Nodes (12): fract(), act, AIM, draw(), meta, PULL, BAYER, bayer() (+4 more)

### Community 90 - "laser-grid.js"
Cohesion: 0.29
Nodes (13): tileFbm(), beams(), cache, cross(), draw(), ghosts(), laser(), meta (+5 more)

### Community 91 - "jellyfish.js"
Cohesion: 0.26
Nodes (13): ARMS, bell(), draw(), drawArms(), drawBell(), drawTentacle(), GRID, halfW() (+5 more)

### Community 92 - "campfire.js"
Cohesion: 0.22
Nodes (13): ASH, BIG_LAYERS, coals(), draw(), log(), LOGS, meta, NL (+5 more)

### Community 93 - "fire-ring.js"
Cohesion: 0.15
Nodes (13): act, create(), EASE, EMBER_LAYERS, HIGH, meta, SLAM, SOOT (+5 more)

### Community 94 - "tesla-coil.js"
Cohesion: 0.22
Nodes (13): ageOf(), ASH, draw(), drawCoil(), drawTorus(), FL, IRON, KEY (+5 more)

### Community 95 - "water-orb.js"
Cohesion: 0.24
Nodes (11): bead(), draw(), drop(), meta, thick(), center(), draw(), drawBack() (+3 more)

### Community 96 - "aurora.js"
Cohesion: 0.21
Nodes (13): BAY, BL, blur(), curtain(), CURTAINS, cyc(), draw(), HV (+5 more)

### Community 97 - "bird.js"
Cohesion: 0.24
Nodes (12): BEAK, BEAKD, bird(), draw(), GRID, lift(), meta, mixPose() (+4 more)

### Community 98 - "eyeball.js"
Cohesion: 0.26
Nodes (12): at(), draw(), drawBack(), eye(), GRID, lid(), look(), LOOKS (+4 more)

### Community 99 - "storm-cloud.js"
Cohesion: 0.19
Nodes (12): billows(), BK, cloud(), draw(), FIELD, FLASHES, GX, GY (+4 more)

### Community 100 - "scanner.js"
Cohesion: 0.24
Nodes (12): act, bodies, body(), bracket(), draw(), ghostCache, ghosts(), meta (+4 more)

### Community 101 - "rain-splash.js"
Cohesion: 0.36
Nodes (12): ageOf(), crown(), crownH(), crownR(), draw(), drawBack(), drops(), field() (+4 more)

### Community 102 - "weather/_lib.js"
Cohesion: 0.19
Nodes (11): cloud(), draw(), LAYERS, meta, moon(), BAYER, FIELDS, glow() (+3 more)

### Community 103 - "snow.js"
Cohesion: 0.27
Nodes (12): pass(), AXIS, bank(), crystal(), DIAG, draw(), drawBack(), drift() (+4 more)

### Community 105 - "painter.js"
Cohesion: 0.20
Nodes (7): BIG, FONTS, MINI, textWidth(), BAYER, OUT, sprites

### Community 106 - "plasma-explosion.js"
Cohesion: 0.20
Nodes (7): bolt(), forks(), star(), meta, shell(), tilted(), medal()

### Community 107 - "void-orb.js"
Cohesion: 0.29
Nodes (11): draw(), drawBack(), gulp(), GULPS, lensing(), meta, orb(), SOURCES (+3 more)

### Community 108 - "spawn-portal.js"
Cohesion: 0.20
Nodes (11): BELCH, DUST, FUME, hole(), lip(), lipAt(), meta, ring() (+3 more)

### Community 109 - "blizzard.js"
Cohesion: 0.32
Nodes (11): bank(), draw(), drawBack(), ground(), gustAt(), GX, LAYERS, meta (+3 more)

### Community 110 - "falling-leaves.js"
Cohesion: 0.30
Nodes (11): draw(), drawBack(), gust(), Hc(), leaf(), leaves(), LITTER, litter() (+3 more)

### Community 111 - "spell-charge.js"
Cohesion: 0.29
Nodes (10): arc(), drawArc(), act, draw(), HOLD, landings, meta, orb() (+2 more)

### Community 112 - "brazier.js"
Cohesion: 0.35
Nodes (10): bowl(), coals(), draw(), meta, NL, stand(), TONGUES, burn() (+2 more)

### Community 113 - "hex-sigil.js"
Cohesion: 0.27
Nodes (6): create(), glyphs(), meta, strokes(), Puffs, ringFast()

### Community 114 - "soul-drain.js"
Cohesion: 0.36
Nodes (10): along(), draw(), drawBack(), landings(), line(), LN, meta, soul() (+2 more)

### Community 115 - "bleeding.js"
Cohesion: 0.25
Nodes (10): act, BEAT_, CLUTCH, draw(), drawBack(), drop(), meta, splat() (+2 more)

### Community 116 - "fountain.js"
Cohesion: 0.40
Nodes (10): along(), arc(), arcs(), basin(), draw(), drawBack(), inEll(), meta (+2 more)

### Community 117 - "rain.js"
Cohesion: 0.33
Nodes (10): crown(), draw(), drawBack(), floor(), layer(), LAYERS, meta, poolAt() (+2 more)

### Community 118 - "User.js"
Cohesion: 0.18
Nodes (9): bcryptjs, express, bcrypt, mongoose, userSchema, bcryptjs@^3.0.2, express@^4.21.2, express (+1 more)

### Community 119 - "games.js"
Cohesion: 0.22
Nodes (8): jwt, protect(), authLimiter, gameSessionLimiter, generalLimiter, rateLimit, express, router

### Community 120 - "rune-circle.js"
Cohesion: 0.40
Nodes (9): floorRing(), glyph(), at(), circle(), draw(), drawBack(), gap(), meta (+1 more)

### Community 121 - "bat.js"
Cohesion: 0.31
Nodes (9): at(), bat(), draw(), frameAt(), FRAMES, GRID, meta, rad() (+1 more)

### Community 122 - "pistol-shots.js"
Cohesion: 0.20
Nodes (9): tracer(), act, AIM, create, keys, KICK, meta, REST_ (+1 more)

### Community 123 - "charge-up.js"
Cohesion: 0.20
Nodes (8): act, ASH, BK, BURST, edges, HOLD, meta, PLASMA

### Community 124 - "spark-arc.js"
Cohesion: 0.29
Nodes (9): heat(), puff(), ASH, CERAMIC, draw(), height(), meta, rodAt() (+1 more)

### Community 125 - "leaf-storm.js"
Cohesion: 0.38
Nodes (9): act, draw(), drawBack(), leaves(), meta, ringR(), swirl(), UP (+1 more)

### Community 126 - "poison-cloud.js"
Cohesion: 0.33
Nodes (9): draw(), drawBack(), height(), meta, plumes(), sheet(), SHEETS, specks() (+1 more)

### Community 127 - "power-star.js"
Cohesion: 0.27
Nodes (9): BEATS, draw(), drawBack(), INK, L, LA, meta, star() (+1 more)

### Community 128 - "glitch.js"
Cohesion: 0.20
Nodes (8): act, BURSTS, draw(), FINE, meta, NF, TWITCH_A, TWITCH_B

### Community 129 - "curse.js"
Cohesion: 0.22
Nodes (9): act, COWER, CRACKS, eyeFire(), EYES, inSkull(), meta, SKULL (+1 more)

### Community 130 - "frozen.js"
Cohesion: 0.24
Nodes (8): act, drawBack(), frost(), meta, PLANS, shake(), since(), STIFF

### Community 131 - "slowed.js"
Cohesion: 0.33
Nodes (9): act, afterglow(), dial(), draw(), drawBack(), hand(), meta, S1 (+1 more)

### Community 132 - "bubbles.js"
Cohesion: 0.33
Nodes (9): bubble(), draw(), drawBack(), each(), meta, MOUTHS, shaft(), surfaceY() (+1 more)

### Community 133 - "arcane-orb.js"
Cohesion: 0.42
Nodes (8): draw(), drawBack(), meta, motes(), orb(), ring(), RINGS, setup()

### Community 134 - "fish-school.js"
Cohesion: 0.33
Nodes (8): caustics(), draw(), fish(), GRID, meta, place(), SCHOOL, bubble()

### Community 135 - "shift"
Cohesion: 0.39
Nodes (8): at(), draw(), drawBack(), GRID, halfW(), meta, sheet(), shift()

### Community 136 - "ice-crystal.js"
Cohesion: 0.36
Nodes (8): crystalFaces(), draw(), drawBack(), hullOf(), LIGHT, meta, motes(), norm()

### Community 137 - "ground-pound.js"
Cohesion: 0.22
Nodes (8): act, AIR, COIL, create, DOWN, HERO_, meta, TOP

### Community 139 - "necro-skulls.js"
Cohesion: 0.44
Nodes (8): draw(), drawBack(), drawSkull(), flame(), meta, SKULL, skullAt(), tail()

### Community 140 - "drip.js"
Cohesion: 0.39
Nodes (8): C_WET, draw(), drawBack(), dripstone(), landAt(), meta, puddle(), ring()

### Community 141 - "ripples.js"
Cohesion: 0.56
Nodes (8): alive(), draw(), drawBack(), meta, power(), radius(), rings(), surface()

### Community 142 - "GameSession.js"
Cohesion: 0.22
Nodes (5): mongoose, mongoose, gameSessionSchema, mongoose, mongoose@^8.18.0

### Community 143 - "loopNoise"
Cohesion: 0.36
Nodes (7): loopNoise(), BASE, draw(), meta, pedestal(), tendril(), BILLOWS

### Community 145 - "hotFirst"
Cohesion: 0.39
Nodes (7): hotFirst(), soft(), draw(), GHOST, ghostTongue(), meta, NL

### Community 146 - "meteor-call.js"
Cohesion: 0.25
Nodes (7): act, CHANT, create, FLINCH, meta, POINT, UP

### Community 147 - "toxic-puddle.js"
Cohesion: 0.50
Nodes (7): bubbles(), draw(), drawBack(), meta, pool(), ribbon(), surf()

### Community 148 - "homing-missile.js"
Cohesion: 0.25
Nodes (5): meta, MISSILE, PATH, progress(), turnSprite()

### Community 149 - "fireflies.js"
Cohesion: 0.54
Nodes (7): cyc(), draw(), drawBack(), firefly(), fly(), grass(), meta

### Community 150 - "fireball-throw.js"
Cohesion: 0.29
Nodes (6): act, create, FLINCH, HOLD, meta, THROWN

### Community 151 - "rocket-launcher.js"
Cohesion: 0.29
Nodes (6): act, create, KICKED, KNEEL, meta, REST_

### Community 153 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 154 - "spear-sweep.js"
Cohesion: 0.33
Nodes (5): act, COCK, meta, OUT_, REST_

### Community 155 - "whip-crack.js"
Cohesion: 0.33
Nodes (5): act, COCK, CRACK_, meta, STANCE

### Community 156 - "lightning-call.js"
Cohesion: 0.33
Nodes (5): act, create, DOWN, meta, UP

### Community 158 - "life-steal.js"
Cohesion: 0.40
Nodes (4): act, FED, GRASP, meta

### Community 159 - "WATER"
Cohesion: 0.50
Nodes (4): WATER, draw(), foam(), meta

### Community 160 - "TypeSlayer ⚔️"
Cohesion: 0.50
Nodes (3): Features, Setup Instructions, TypeSlayer ⚔️

### Community 162 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, start, test

## Knowledge Gaps
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fit()` connect `fit` to `WHITE`, `sparkle`, `smooth`, `band`, `ease`, `TAU`, `resurrection.js`, `freeze.js`, `stunned.js`, `core/index.js`, `luma`, `flying-skull.js`, `smite.js`, `noise`, `math.js`, `lerp`, `disintegrate.js`, `spin-slash.js`, `projectiles/_lib.js`, `READY`, `meteor.js`, `double-slash.js`, `heavy-cleave.js`, `chain-lightning.js`, `cycle`, `sim.js`, `clamp`, `rocket.js`, `status/_lib.js`, `storm.js`, `pickups/_lib.js`, `force-field.js`, `fire/_lib.js`, `clip`, `grasping-hands.js`, `lightning/_lib.js`, `teleporter-pad.js`, `fog.js`, `haste.js`, `mix`, `rand`, `jetpack.js`, `snake.js`, `black-hole.js`, `magic-circle-cast.js`, `electrified.js`, `potion.js`, `key-glint.js`, `slime.js`, `fireball.js`, `crystal-shard.js`, `loot-beam.js`, `energy-core.js`, `rng`, `tileNoise`, `wrap`, `chest-open.js`, `dark-explosion.js`, `splash.js`, `portal.js`, `fx/index.js`, `lightning-strike.js`, `gem-spin.js`, `rage.js`, `arcane/_lib.js`, `laser-grid.js`, `jellyfish.js`, `campfire.js`, `fire-ring.js`, `tesla-coil.js`, `water-orb.js`, `aurora.js`, `bird.js`, `eyeball.js`, `storm-cloud.js`, `scanner.js`, `rain-splash.js`, `weather/_lib.js`, `snow.js`, `plasma-explosion.js`, `void-orb.js`, `spawn-portal.js`, `blizzard.js`, `falling-leaves.js`, `spell-charge.js`, `brazier.js`, `hex-sigil.js`, `soul-drain.js`, `bleeding.js`, `fountain.js`, `rain.js`, `rune-circle.js`, `bat.js`, `charge-up.js`, `spark-arc.js`, `leaf-storm.js`, `poison-cloud.js`, `power-star.js`, `glitch.js`, `curse.js`, `frozen.js`, `slowed.js`, `bubbles.js`, `arcane-orb.js`, `fish-school.js`, `shift`, `ice-crystal.js`, `necro-skulls.js`, `drip.js`, `ripples.js`, `loopNoise`, `hotFirst`, `toxic-puddle.js`, `homing-missile.js`, `fireflies.js`, `spear-sweep.js`, `whip-crack.js`, `life-steal.js`, `WATER`?**
  _High betweenness centrality (0.149) - this node is a cross-community bridge._
- **Should `client/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06707317073170732 - nodes in this community are weakly interconnected._
- **Why does `clamp()` connect `clamp` to `fit`, `WHITE`, `sparkle`, `smooth`, `band`, `ease`, `TAU`, `resurrection.js`, `freeze.js`, `Painter`, `stunned.js`, `core/index.js`, `luma`, `flying-skull.js`, `act.js`, `smite.js`, `noise`, `math.js`, `lerp`, `disintegrate.js`, `spin-slash.js`, `projectiles/_lib.js`, `READY`, `meteor.js`, `double-slash.js`, `heavy-cleave.js`, `chain-lightning.js`, `cycle`, `sim.js`, `rocket.js`, `status/_lib.js`, `storm.js`, `pickups/_lib.js`, `force-field.js`, `fire/_lib.js`, `clip`, `grasping-hands.js`, `lightning/_lib.js`, `teleporter-pad.js`, `fog.js`, `mix`, `jetpack.js`, `snake.js`, `black-hole.js`, `magic-circle-cast.js`, `electrified.js`, `potion.js`, `key-glint.js`, `slime.js`, `fireball.js`, `crystal-shard.js`, `loot-beam.js`, `energy-core.js`, `Writing an effect`, `rng`, `tileNoise`, `wrap`, `chest-open.js`, `dark-explosion.js`, `splash.js`, `portal.js`, `lightning-strike.js`, `gem-spin.js`, `rage.js`, `arcane/_lib.js`, `laser-grid.js`, `jellyfish.js`, `campfire.js`, `fire-ring.js`, `tesla-coil.js`, `water-orb.js`, `aurora.js`, `bird.js`, `eyeball.js`, `storm-cloud.js`, `scanner.js`, `rain-splash.js`, `weather/_lib.js`, `snow.js`, `painter.js`, `plasma-explosion.js`, `void-orb.js`, `spawn-portal.js`, `blizzard.js`, `falling-leaves.js`, `brazier.js`, `hex-sigil.js`, `fountain.js`, `rain.js`, `bat.js`, `charge-up.js`, `spark-arc.js`, `leaf-storm.js`, `poison-cloud.js`, `power-star.js`, `glitch.js`, `frozen.js`, `slowed.js`, `bubbles.js`, `fish-school.js`, `shift`, `ice-crystal.js`, `necro-skulls.js`, `drip.js`, `ripples.js`, `loopNoise`, `Plume`, `hotFirst`, `toxic-puddle.js`, `homing-missile.js`, `fireflies.js`, `Gas`, `spear-sweep.js`, `whip-crack.js`, `Particles`, `life-steal.js`, `WATER`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `.create` be split into smaller, more focused modules?**
  _Cohesion score 0.1437908496732026 - nodes in this community are weakly interconnected._
- **Why does `mix()` connect `mix` to `fit`, `WHITE`, `sparkle`, `smooth`, `band`, `ease`, `TAU`, `resurrection.js`, `freeze.js`, `fxlib.mjs`, `stunned.js`, `luma`, `flying-skull.js`, `act.js`, `smite.js`, `math.js`, `lerp`, `disintegrate.js`, `projectiles/_lib.js`, `meteor.js`, `heavy-cleave.js`, `chain-lightning.js`, `cycle`, `sim.js`, `clamp`, `rocket.js`, `status/_lib.js`, `storm.js`, `fire/_lib.js`, `clip`, `grasping-hands.js`, `lightning/_lib.js`, `teleporter-pad.js`, `fog.js`, `rand`, `jetpack.js`, `snake.js`, `black-hole.js`, `potion.js`, `key-glint.js`, `fireball.js`, `loot-beam.js`, `energy-core.js`, `rng`, `wrap`, `chest-open.js`, `dark-explosion.js`, `fx/index.js`, `lightning-strike.js`, `gem-spin.js`, `rage.js`, `laser-grid.js`, `jellyfish.js`, `campfire.js`, `fire-ring.js`, `tesla-coil.js`, `aurora.js`, `bird.js`, `eyeball.js`, `weather/_lib.js`, `snow.js`, `void-orb.js`, `spawn-portal.js`, `blizzard.js`, `falling-leaves.js`, `brazier.js`, `hex-sigil.js`, `rain.js`, `bat.js`, `charge-up.js`, `spark-arc.js`, `glitch.js`, `curse.js`, `frozen.js`, `fish-school.js`, `necro-skulls.js`, `loopNoise`, `hotFirst`, `toxic-puddle.js`, `homing-missile.js`, `fireflies.js`, `life-steal.js`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `routes/auth.js` be split into smaller, more focused modules?**
  _Cohesion score 0.13450292397660818 - nodes in this community are weakly interconnected._
- **Should `server/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11462450592885376 - nodes in this community are weakly interconnected._