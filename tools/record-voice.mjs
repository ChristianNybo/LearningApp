/**
 * Records everything the game says with a Cartesia voice, into src/voice.
 * Only new sentences are recorded, so running it again is cheap.
 *
 *   CARTESIA_API_KEY=... node tools/record-voice.mjs            record what is missing
 *   CARTESIA_API_KEY=... node tools/record-voice.mjs --redo sol record "sol" again ("|" between several)
 *   node tools/record-voice.mjs --dry-run                       count what is missing
 *
 * The key is only read from the environment. Never write it in a file here: the repository is public.
 * Needs ffmpeg. Behind a proxy, also set NODE_USE_ENV_PROXY=1.
 */
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const VOICE_ID = 'eb929394-68e7-4e08-bd2f-e7055728a5e1'; // Mette
const MODEL = process.env.CARTESIA_MODEL ?? 'sonic-3.6-2026-08-27';
const API_VERSION = '2026-08-14';
const SAMPLE_RATE = 24000;
const PARALLEL = 2;
const INDEX_FILE = 'src/voice/da-DK.json';
/** What the phone's voice says until it is recorded. */
const UNRECORDED_FILE = 'src/voice/unrecorded.json';
const PACK_FILE = 'src/voice/da-DK.bin';

const ONES = 'nul et to tre fire fem seks syv otte ni ti elleve tolv tretten fjorten femten seksten sytten atten nitten'.split(' ');
const TENS = 'tyve tredive fyrre halvtreds tres halvfjerds firs halvfems'.split(' ');
const numberWord = (n) => {
  if (n < 20) return ONES[n];
  const tens = TENS[Math.floor(n / 10) - 2];
  return n % 10 === 0 ? tens : `${n % 10 === 1 ? 'en' : ONES[n % 10]}og${tens}`;
};

/** Spells out what a voice could misread: "1." is "første" in Danish, and "s" is not a word. */
function pronounceable(sentence) {
  const text = sentence
    .replace(/\b1 klods\b/, 'en klods')
    .replace(/\d+/g, (n) => numberWord(Number(n)))
    .replace(/(?<!\p{L})\p{L}(?=[.?]$)/u, (letter) => letter.toUpperCase());
  return text[0].toUpperCase() + text.slice(1);
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function synthesize(transcript) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch('https://api.cartesia.ai/tts/bytes', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.CARTESIA_API_KEY}`,
        'Cartesia-Version': API_VERSION,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model_id: MODEL,
        transcript,
        voice: { mode: 'id', id: VOICE_ID },
        language: 'da',
        generation_config: { speed: 0.9 },
        output_format: { container: 'raw', encoding: 'pcm_s16le', sample_rate: SAMPLE_RATE },
      }),
    });
    if (response.ok) return new Int16Array(await response.arrayBuffer());
    const message = `${response.status} ${(await response.text()).slice(0, 300)}`;
    if (attempt === 5 || ![429, 500, 502, 503].includes(response.status)) throw new Error(message);
    await pause(1500 * attempt);
  }
}

/** Cuts silence at both ends and evens out the volume. */
function tidy(samples) {
  const threshold = 350;
  const first = samples.findIndex((s) => Math.abs(s) > threshold);
  const last = samples.findLastIndex((s) => Math.abs(s) > threshold);
  if (last - first < SAMPLE_RATE * 0.05) throw new Error('The recording is silent');
  const margin = Math.round(SAMPLE_RATE * 0.05);
  const cut = samples.slice(Math.max(0, first - margin), last + margin);
  const peak = cut.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
  return cut.map((s) => (s * 29000) / peak);
}

function toMp3(samples) {
  return new Promise((resolve, reject) => {
    const args = `-v error -f s16le -ar ${SAMPLE_RATE} -ac 1 -i - -c:a libmp3lame -b:a 40k -map_metadata -1 -id3v2_version 0 -f mp3 -`;
    const ffmpeg = spawn('ffmpeg', args.split(' '));
    const chunks = [];
    ffmpeg.stdout.on('data', (chunk) => chunks.push(chunk));
    ffmpeg.stderr.pipe(process.stderr);
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error('ffmpeg failed'))));
    ffmpeg.stdin.end(Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength));
  });
}

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { allSentences } = await vite.ssrLoadModule('/src/voice/lines.ts');
const { daDK } = await vite.ssrLoadModule('/src/i18n/da-DK.ts');
await vite.close();

const sentences = allSentences(daDK);
const index = JSON.parse(await readFile(INDEX_FILE, 'utf8'));
const pack = await readFile(PACK_FILE);
const clips = new Map(Object.entries(index).map(([key, [start, size]]) => [key, pack.subarray(start, start + size)]));

const redoAt = process.argv.indexOf('--redo');
const redo = redoAt > 0 ? process.argv[redoAt + 1].split('|') : [];
const todo = [...sentences].filter(([key]) => !clips.has(key) || redo.includes(key));
const characters = todo.reduce((sum, [, sentence]) => sum + pronounceable(sentence).length, 0);
console.log(`${sentences.size} sentences, ${todo.length} to record, about ${characters} credits`);

const listUnrecorded = () =>
  writeFile(UNRECORDED_FILE, `${JSON.stringify([...sentences.keys()].filter((key) => !clips.has(key)), null, 2)}\n`);

async function save() {
  await listUnrecorded();
  const entries = [...sentences.keys()].filter((key) => clips.has(key)).map((key) => [key, clips.get(key)]);
  let start = 0;
  const lines = entries.map(([key, { length }]) => {
    const line = `${JSON.stringify(key)}: [${start}, ${length}]`;
    start += length;
    return line;
  });
  await writeFile(INDEX_FILE, `{\n  ${lines.join(',\n  ')}\n}\n`);
  await writeFile(PACK_FILE, Buffer.concat(entries.map(([, clip]) => clip)));
  console.log(`Saved ${entries.length} clips, ${Math.round(start / 1024)} kB`);
}

if (process.argv.includes('--dry-run')) {
  await listUnrecorded();
  process.exit();
}
if (!process.env.CARTESIA_API_KEY) throw new Error('Set CARTESIA_API_KEY first');

const queue = [...todo];
let failure = null;
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (queue.length > 0 && !failure) {
      const [key, sentence] = queue.shift();
      try {
        clips.set(key, await toMp3(tidy(await synthesize(pronounceable(sentence)))));
      } catch (error) {
        failure = new Error(`"${sentence}": ${error.message}`);
      }
    }
  }),
);
// Keep what was recorded even if the credits ran out on the way.
await save();
if (failure) throw failure;
