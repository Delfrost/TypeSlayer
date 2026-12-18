import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Game from './Game.jsx';
import { initializeGame } from '../game/main.js';
import { combatAudio } from '../game/CombatAudio';

vi.mock('../game/main.js', () => ({ initializeGame: vi.fn(), destroyGame: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../game/CombatAudio', () => ({
  combatAudio: { preferences: {}, unlock: vi.fn(), startMusic: vi.fn(), stopMusic: vi.fn(), setPaused: vi.fn(), setCinematic: vi.fn() }
}));

let root;
let host;
let bridge;
const words = [{ id: 'a', word: 'frost', type: 'Briar Hound' }];

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<Game onComplete={() => {}} />));
  bridge = initializeGame.mock.calls.at(-1)[2];
  bridge.typeWord = vi.fn(() => false);
  await act(async () => host.querySelector('.foundry-skip').click());
  await act(async () => bridge.onWordsUpdate(words));
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.clearAllMocks();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

async function type(value) {
  const input = host.querySelector('.console-typing-input');
  await act(async () => Simulate.change(input, { target: { value }, nativeEvent: { data: value.at(-1) } }));
  return input;
}

it('clears an unfinished word when its enemy leaves play', async () => {
  const input = await type('fro');
  await act(async () => bridge.onWordsUpdate([{ id: 'b', word: 'storm' }]));
  expect(input.value).toBe('');
  await type('sto');
  expect(input.value).toBe('sto');
});

it('keeps the input when another target still shares its prefix', async () => {
  const input = await type('fro');
  await act(async () => bridge.onWordsUpdate([{ id: 'b', word: 'frozen' }]));
  expect(input.value).toBe('fro');
});

it('lets Enter clear an invalid word before the next word is typed', async () => {
  const input = await type('mistyped');
  await act(async () => Simulate.keyDown(input, { key: 'Enter', nativeEvent: {} }));
  expect(input.value).toBe('');
  await type('fr');
  expect(input.value).toBe('fr');
});

it('still clears and attacks on a complete word without Enter', async () => {
  const input = await type('frost');
  expect(bridge.typeWord).toHaveBeenCalledWith('frost');
  expect(input.value).toBe('');
});

it('keeps battlefield targets in one accessible list as enemies accumulate', async () => {
  await act(async () => bridge.onWordsUpdate(Array.from({ length: 30 }, (_, id) => ({
    id: String(id), word: 'frost', type: 'Briar Hound'
  }))));
  expect(host.querySelectorAll('.battlefield-targets')).toHaveLength(1);
  expect(host.querySelectorAll('.battlefield-targets .minion-word-row')).toHaveLength(30);
  expect(host.querySelector('.minions-count-label').textContent).toContain('30');
  expect(host.querySelector('.minions-scroll-rack')).toBeNull();
});

it('starts the chapter score and clears it when a shot is skipped', () => {
  expect(combatAudio.setCinematic).toHaveBeenCalledWith('arrival', 1);
  expect(combatAudio.setCinematic).toHaveBeenCalledWith(null);
});
