const singleWords = [
  'ash bark birch bloom bough brook cedar clearing deer dusk fern flint glade grove hazel ivy leaf moss oak path pine reed root sap seed shade spoil stone thorn trail twig vine willow',
  'anchor basin boat buoy channel current dock drift eddy ferry flood fog ford harbor hook lantern lock marsh mist moor oar pier plank pond pool ripple rope shallows shoal silt skiff tide wake wreck',
  'anvil armor banner bastion buckle captain chain clamp cordon crank crest forge gate guard hammer hinge iron latch legion mason mortar pike rampart rivet sentry shield siege spire steel stone tower vault watch',
  'ancestor braziers cinders coronet courtier crimson dynasty epitaph furnace graveyard heirloom herald inferno kingdom monument mourning overthrow palace prince pyre reliquary revenant scepter sepulcher sootbound sovereign testament throne tribunal vassal verdict wreath'
].map(bank => bank.split(' '));

const lateWords = [
  {
    mood: ['hollow', 'silent', 'broken', 'bronze', 'silver', 'distant', 'fallen', 'waning'],
    objects: ['bell', 'arrow', 'toll', 'echo', 'ward', 'keepsake', 'chime', 'spire'],
    actions: ['ring', 'mend', 'free', 'strike', 'find']
  },
  {
    mood: ['frozen', 'ashen', 'molten', 'forged', 'tempered', 'burning', 'silent', 'glowing'],
    objects: ['steel', 'hammer', 'rivet', 'sigil', 'forge', 'anvil', 'tongs', 'hearth'],
    actions: ['stoke', 'mend', 'stir', 'cool', 'raise']
  }
];

const bossWords = [
  { objects: ['clapper', 'bell', 'root', 'path', 'grove', 'thorn'] },
  { objects: ['ledger', 'rope', 'lantern', 'oar', 'anchor', 'ferry'], places: ['on the far bank', 'below the landing', 'beneath the water', 'across the marsh'], threats: ['the tide rises', 'the current turns', 'the lantern goes out'] },
  { objects: ['gate', 'seal', 'wall', 'order', 'chain', 'banner'], places: ['under the arch', 'at the gatehouse', 'beyond the rampart', 'by the watchtower'], threats: ['the gate closes', 'the watch returns', 'the last torch dies'] },
  { objects: ['crown', 'grave', 'scepter', 'throne', 'pyre', 'heirloom'], places: ['beneath the throne', 'inside the courtyard', 'near the empty grave', 'among the ashes'], threats: ['the ashes rise', 'the court falls silent', 'the last ember fades'] },
  { objects: ['clapper', 'ledger', 'arrow', 'bell', 'chime', 'ward'], places: ['under the bell', 'on the tower steps', 'beside the ledger', 'above the city'], threats: ['the warden lets fly', 'the bronze goes still', 'the last note dies'] }
];

const bossTemplates = [
  [
    (word, place) => 'The ' + word + ' lies ' + place,
    (word, threat) => 'Find the ' + word + ' before ' + threat
  ],
  [
    (word, place) => 'Search for the ' + word + ' ' + place,
    (word, threat) => 'Secure the ' + word + ' before ' + threat
  ],
  [
    (word, place) => 'Look for the ' + word + ' ' + place + ' where the court once gathered',
    (word, threat) => 'Carry the ' + word + ' out of the fallen court before ' + threat
  ],
  [
    (word, place) => 'The ' + word + ' lies ' + place + ' where the lost voices are held',
    (word, threat) => 'Read the name by the ' + word + ' before ' + threat + ' at the tower'
  ]
];

const foundryParts = [
  ['The hammer holds', 'The ward hides', 'The forge bears'].flatMap(start =>
    ['the smith’s name.', 'the name of its maker.', 'a name carved in iron.'].map(end => start + ' ' + end.replace('’', "'"))),
  ['Elin, your name is', 'Elin, your voice is', 'Elin, your mark is'].flatMap(start =>
    ['still in the iron.', 'carved in the steel.', 'here in the forge.'].map(end => start + ' ' + end)),
  ['Elin, let the', 'Elin, leave the', 'Elin, rest by the'].flatMap(start =>
    ['ancient bell', 'frozen forge', 'silent anvil'].map(object => start + ' ' + object + (start.endsWith('let the') ? ' rest.' : '.')))
];

export function promptsConflict(first, second) {
  return first.startsWith(second) || second.startsWith(first);
}

function minionPool(level) {
  if (level <= 4) return singleWords[level - 1];
  const { mood, objects, actions } = lateWords[level - 5];
  return mood.flatMap(adjective => objects.map(object => adjective + ' ' + object))
    .concat(actions.flatMap(action => objects.map(object => action + ' the ' + object)))
    .filter(word => word.length <= 20);
}

function bossPool(level, phase) {
  if (level === 6) return foundryParts[phase];
  const { objects, places, threats } = bossWords[level - 1];
  if (level === 1) {
    return objects.flatMap(object => ['Look for the ', 'Find the ', 'Stay by the '].map(start => start + object));
  }
  const [landmark, warning] = bossTemplates[level - 2];
  return objects.flatMap(object => [
    ...places.map(place => landmark(object, place)),
    ...threats.map(threat => warning(object, threat))
  ]);
}

/** One deck per road. Recent draws carry across runs in the same browser. */
export function createRoadPrompts(level, random = Math.random, storage) {
  if (storage === undefined) {
    try { storage = globalThis.localStorage; } catch { /* Guest play can use a memory-only deck. */ }
  }

  const histories = new Map();
  const used = new Map();
  function draw(kind, options, blocked, windowSize) {
    const key = 'typeslayer.prompts.' + level + '.' + kind;
    if (!histories.has(key)) {
      let previous;
      try { previous = JSON.parse(storage?.getItem(key)); } catch { /* Invalid or unavailable storage. */ }
      histories.set(key, Array.isArray(previous) ? previous.filter(value => typeof value === 'string').slice(-windowSize) : []);
      used.set(key, new Set());
    }
    const history = histories.get(key);
    const thisRun = used.get(key);
    const eligible = options.filter(word => !blocked.some(other => promptsConflict(word, other)));
    // Exhaust the unused choices before repeating a prompt from this run.
    const pools = [
      eligible.filter(word => !thisRun.has(word) && !history.includes(word)),
      eligible.filter(word => !thisRun.has(word)),
      eligible.filter(word => !history.includes(word)),
      eligible
    ];
    const choices = pools.find(pool => pool.length);
    if (!choices) return undefined;
    const word = choices[Math.floor(random() * choices.length)];
    thisRun.add(word);
    history.push(word);
    if (history.length > windowSize) history.shift();
    try { storage?.setItem(key, JSON.stringify(history)); } catch { /* Continue with the local history. */ }
    return word;
  }

  const minions = minionPool(level);
  return {
    minion: blocked => draw('minions', minions, blocked, 20),
    boss: (phase = 0) => draw(level === 6 ? 'boss-' + phase : 'boss', bossPool(level, phase), [], level === 6 ? 6 : 12)
  };
}

