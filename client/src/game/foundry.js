const art = '/assets/foundry';

export const foundry = {
  level: 6,
  title: 'The Frostbound Foundry',
  boss: 'Frostforged Sentinel',
  kills: 9,
  words: ['ash', 'bell', 'chill', 'cinder', 'coal', 'forge', 'frost', 'iron', 'rime', 'rivet', 'sigil', 'slag', 'spark', 'steel', 'tongs'],
  arrival: 'A second bell rings beneath Delfrost. Follow the sound into the forge and find the name it still holds.',
  weapons: [
    { id: 'frost', name: 'Frostblade', image: `${art}/frostblade.png`, combo: 3, effect: 'Slows the wave' },
    { id: 'storm', name: 'Stormbow', image: `${art}/stormbow.png`, combo: 6, effect: 'Blocks one hit' },
    { id: 'fusion', name: 'Tempest Break', combo: 9, effect: 'Slow and shield' }
  ],
  phases: [
    { attack: 'Rime Hammer', sentence: 'The hammer holds the name of the smith.', weapon: 'frost', approach: 16000 },
    { attack: 'Stormcall', sentence: 'The name is Elin. Let the iron remember.', weapon: 'storm', approach: 14500 },
    { attack: 'White Tempest', sentence: 'Elin, your work is done. Let the bell rest.', weapon: 'fusion', approach: 13000 }
  ],
  shots: {
    arrival: { image: `${art}/arrival.webp`, title: 'The second bell', line: 'Delfrost’s bell fell silent at dawn. At dusk, another answered from below the city.', action: 'Enter the foundry' },
    reveal: { image: `${art}/reveal.webp`, title: 'Frostforged Sentinel', line: 'The Sentinel lifts a hammer carved with a name. “My maker is still inside. The bell won’t let her go.”', action: 'Face the Sentinel' },
    fracture: { image: `${art}/fracture.webp`, title: 'A name in the iron', line: 'Your first strike splits the ward. A woman’s voice slips through the crack. “Tell it my name. It was built to listen.”', action: 'Break the ward' },
    dawn: { image: `${art}/dawn.webp`, title: 'The last toll', line: 'The Sentinel kneels beside the bell. As the frost melts, it says its maker’s name for the first time.', action: 'Finish chapter' }
  }
};
