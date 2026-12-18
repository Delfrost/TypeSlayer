import { campaignStory } from './campaignStory.js';
import { foundry } from './foundry.js';

export const LIFE_HEALTH = 6;
export const HIT_DAMAGE = { bow: 2, slash: 3, hex: 3, boss: LIFE_HEALTH };
export const ENEMIES = {
  hound: { key: 'hound', name: 'Briar Hound', color: '#a9d486', points: 10, speed: 49, attack: 'slash' },
  swordsman: { key: 'swordsman', name: 'Grave Swordsman', color: '#c7dcf0', points: 20, speed: 40, attack: 'slash' },
  archer: { key: 'archer', name: 'Reed Archer', color: '#edb772', points: 30, speed: 46, attack: 'bow', range: 0.61, cadence: 4000 },
  hex: { key: 'hex', name: 'Hexbinder', color: '#e8b6ff', points: 35, speed: 37, attack: 'hex', range: 0.68, cadence: 4600 }
};

const art = '/assets/campaign';
const weapon = (id, name, image, effect) => ({ id, name, image: `${art}/${image}.png`, effect });
const [frost, storm, fusion] = foundry.weapons;
const ember = weapon('fire', 'Cinder Axe', 'cinder-axe', 'Grants 30 points');
const rune = weapon('rune', 'Ledger Staff', 'ledger-staff', 'Restores 2 health');
const quake = weapon('earth', 'Gatebreaker', 'gatebreaker', 'Slows the wave');
const bolt = { ...storm, id: 'bolt', name: 'Bellstrike', effect: 'Calls lightning and wards you' };

const profiles = [
  { id: 'briar', title: 'The Forest Road', boss: 'The Briar Keeper', threats: [['Root Break', 'earth'], ['Rime Thorns', 'frost']],
    roster: ['swordsman', 'hound', 'hound'], weapons: [frost, storm, fusion],
    relic: ['Mara’s Charm', 'charm', 'health', 'Restore 3 health'] },
  { id: 'ferryman', title: 'The Drowned Crossing', boss: 'The Drowned Ferryman', threats: [['Drowned Current', 'frost'], ['Marsh Lightning', 'storm']],
    roster: ['archer', 'hound', 'swordsman', 'archer'], weapons: [frost, ember, bolt],
    relic: ['Ferry Token', 'ferry', 'shield', 'Block one hit'] },
  { id: 'captain', title: 'The Iron Gate', boss: 'The Gate Captain', threats: [['Gate Quake', 'earth'], ['Iron Runeburst', 'rune']],
    roster: ['swordsman', 'archer', 'hex', 'swordsman'], weapons: [quake, rune, bolt],
    relic: ['Captain’s Seal', 'seal', 'slow', 'Slow enemies for 5 seconds'] },
  { id: 'king', title: 'The Ashen Court', boss: 'The Ashen King', threats: [['Crownfire', 'fire'], ['Royal Hex', 'rune']],
    roster: ['hex', 'swordsman', 'archer', 'hound', 'hex'], weapons: [ember, rune, fusion],
    relic: ['Ember Crown', 'crown', 'score', 'Gain 100 points'] },
  { id: 'warden', title: 'The Bell Tower', boss: 'The Last Warden', threats: [['Warden’s Arrow', 'bow'], ['Bellstrike', 'storm'], ['Bell’s Fury', 'fusion']],
    roster: ['archer', 'hex', 'swordsman', 'archer', 'hound'], weapons: [quake, bolt, fusion],
    relic: ['Bell Shard', 'shard', 'shield', 'Block one hit'] }
];

export const roads = [
  ...profiles.map((road, index) => {
    const story = campaignStory[index];
    const image = `${art}/${road.id}-scene.webp`;
    return {
      ...road, level: index + 1, arrival: story.arrival,
      sprite: `${art}/${road.id}.png`,
      shots: {
        arrival: { image, title: road.title, line: story.arrival, action: 'Enter chapter' },
        reveal: { image, portrait: `${art}/${road.id}.png`, title: road.boss, line: story.boss, action: 'Face the boss' },
        dawn: { image: index === 4 ? art + '/dawn.webp' : image, title: story.endingTitle, line: story.ending, action: 'Finish chapter' }
      }
    };
  }),
  { ...foundry, id: 'foundry', sprite: '/assets/foundry/sentinel.png',
    roster: ['swordsman', 'archer', 'hex', 'hound', 'archer', 'hex'],
    relic: ['Smith’s Keepsake', 'keepsake', 'health', 'Restore 3 health'] }
].map(road => ({
  ...road,
  kills: 7 + road.level * 2,
  spawnRate: road.level >= 5 ? 2150 - (road.level - 5) * 120 : 2400 - road.level * 170,
  maxActiveEnemies: road.level >= 5 ? 3 : 4,
  linkedEvery: road.level <= 3 ? 3 : 0,
  allySpawnChance: Math.min(0.25, 0.15 + (road.level - 1) * 0.02),
  relicIcon: `${art}/relic-${road.level}.png`,
  weapons: road.weapons.map((item, index) => ({ ...item, combo: (index + 1) * 3 }))
}));

export function roadAt(level) {
  return roads[level - 1];
}

export function nextHealth(health, lives, damage) {
  const remaining = health - damage;
  if (remaining > 0) return { health: remaining, lives };
  return { health: lives > 1 ? LIFE_HEALTH : 0, lives: lives - 1 };
}
