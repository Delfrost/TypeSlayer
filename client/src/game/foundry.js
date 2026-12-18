const art = '/assets/foundry';

export const foundry = {
  level: 6,
  title: 'The Frostbound Foundry',
  boss: 'Frostforged Sentinel',
  arrival: 'The tower gave back its names. One stayed behind. Follow Elin’s answering bell to the forge beneath Delfrost.',
  weapons: [
    { id: 'frost', name: 'Frostblade', image: `${art}/frostblade.png`, combo: 3, effect: 'Slows the wave' },
    { id: 'storm', name: 'Stormbow', image: `${art}/stormbow.png`, combo: 6, effect: 'Blocks one hit' },
    { id: 'fusion', name: 'Tempest Break', combo: 9, effect: 'Slow and shield' }
  ],
  phases: [
    { attack: 'Rime Hammer', weapon: 'frost', approach: 16000 },
    { attack: 'Stormcall', weapon: 'storm', approach: 14500 },
    { attack: 'White Tempest', weapon: 'fusion', approach: 13000 }
  ],
  shots: {
    arrival: { image: `${art}/arrival.webp`, title: 'The second bell', line: 'The warden heard his daughter answer from below the tower. At the forge door, Ivo hands you the ledger. Elin is the last name left to read.', action: 'Enter the foundry' },
    reveal: { image: `${art}/reveal.webp`, title: 'Frostforged Sentinel', line: 'The Frostforged Sentinel lifts the hammer Elin made it with. It knows its maker only by the sound of her work. “I’ve been keeping the forge warm,” it says.', action: 'Face the Sentinel' },
    fracture: { image: `${art}/fracture.webp`, title: 'A name in the iron', line: 'Your first strike splits the ward. Elin speaks from inside the hammer. “I built it to hear its name. Nobody ever taught it mine.”', action: 'Break the ward' },
    dawn: { image: `${art}/dawn.webp`, title: 'The last toll', line: 'The Sentinel kneels and says Elin’s name. The hammer cools. Above you, the warden hears the last bell fall quiet, and Ivo closes the ledger.', action: 'Finish chapter' }
  }
};
