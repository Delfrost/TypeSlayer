import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { voiceLines } from '../client/src/game/voiceLines.js';

const enginePath = process.argv[2];
if (!enginePath) throw new Error('Pass the path to espeak-ng.js from @echogarden/espeak-ng-emscripten.');

const { default: load } = await import(pathToFileURL(resolve(enginePath)));
const { eSpeakNGWorker } = await load();
const worker = new eSpeakNGWorker();
const profiles = {
  guide: { voice: 'en-gb+m3', rate: 0.93, pitch: 0.95, range: 0.9, filters: 'highpass=f=110,lowpass=f=6800' },
  ally: { voice: 'en-us+f3', rate: 1.02, pitch: 1.16, range: 1.1, filters: 'highpass=f=150,lowpass=f=7200' },
  boss: { voice: 'en-gb+m1', rate: 0.84, pitch: 0.65, range: 0.76, filters: 'highpass=f=65,lowpass=f=5200,aecho=0.86:0.86:61:0.18' }
};
const characterVoices = {
  'boss-1': { voice: 'en-gb+m1', pitch: 0.72 },
  'boss-2': { voice: 'en-us+m3', pitch: 0.85, rate: 0.94 },
  'boss-3': { voice: 'en-gb+m4', pitch: 0.7 },
  'boss-4': { voice: 'en-us+m5', pitch: 0.64, rate: 0.85 },
  'boss-5': { voice: 'en-gb+m6', pitch: 0.56, rate: 0.79 },
  'extra_life': { voice: 'en-us+f2' },
  'combo_multiplier': { voice: 'en-gb+m3', pitch: 0.94 },
  'time_slow': { voice: 'en-us+f4', rate: 0.96 },
  shield: { voice: 'en-gb+f1', pitch: 1.05 }
};

const directory = fileURLToPath(new URL('../client/public/assets/voice/', import.meta.url));
mkdirSync(directory, { recursive: true });

for (const [id, [role, text]] of Object.entries(voiceLines)) {
  const profile = { ...profiles[role], ...characterVoices[id] };
  worker.set_voice(profile.voice);
  worker.set_rate(profile.rate);
  worker.set_pitch(profile.pitch);
  worker.set_range(profile.range);

  const chunks = [];
  worker.synthesize(text, samples => {
    if (samples?.length) chunks.push(Buffer.from(new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength)));
  });
  if (!chunks.length) throw new Error('No audio samples rendered for ' + id);

  const ffmpeg = spawnSync(process.env.ESPEAK_FFMPEG || 'ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', '22050', '-ac', '1', '-i', 'pipe:0',
    '-af', profile.filters + ',loudnorm=I=-19:TP=-2:LRA=7', '-ar', '24000', '-ac', '1',
    '-c:a', 'libmp3lame', '-b:a', '48k', resolve(directory, id + '.mp3')
  ], { input: Buffer.concat(chunks), windowsHide: true });
  if (ffmpeg.error) throw ffmpeg.error;
  if (ffmpeg.status) throw new Error(ffmpeg.stderr.toString());
  console.log(id + '.mp3');
}
