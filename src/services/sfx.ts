/** Short synthesised cues, so they need no audio files. */

let context: AudioContext | null = null;

/** Must first run inside a tap, because mobile browsers block sound until then. */
export function unlockSfx() {
  try {
    context ??= new AudioContext();
    // Otherwise the silent switch on an iPhone also turns off the voice.
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
    if (audioSession) audioSession.type = 'playback';
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch {
    // The game works without sound.
  }
}

/** The shared audio output, or null if the browser does not let it start within a moment. */
export async function runningAudio(): Promise<AudioContext | null> {
  unlockSfx();
  for (let i = 0; i < 10 && context && context.state !== 'running'; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return context?.state === 'running' ? context : null;
}

interface Tone {
  from: number;
  to?: number;
  at?: number;
  length: number;
  volume?: number;
  type?: OscillatorType;
}

function play(tones: Tone[]) {
  if (context?.state !== 'running') return;
  for (const { from, to = from, at = 0, length, volume = 0.18, type = 'sine' } of tones) {
    const start = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }
}

export const sfx = {
  place: () => play([{ from: 340, to: 620, length: 0.09 }]),
  break: () => play([{ from: 420, to: 150, length: 0.16, type: 'triangle' }]),
  correct: () =>
    play([
      { from: 659, length: 0.25 },
      { from: 880, at: 0.12, length: 0.4 },
    ]),
  munch: () =>
    play([
      { from: 260, to: 180, length: 0.07, volume: 0.1, type: 'triangle' },
      { from: 300, to: 200, at: 0.09, length: 0.07, volume: 0.1, type: 'triangle' },
    ]),
  /** An egg that rolls into the grass. */
  lay: () =>
    play([
      { from: 520, to: 260, length: 0.14, type: 'triangle' },
      { from: 700, to: 900, at: 0.18, length: 0.12 },
    ]),
  /** Soft and low. Never a buzzer. */
  retry: () => play([{ from: 330, to: 294, length: 0.22, volume: 0.1 }]),
  celebrate: () =>
    play([523, 659, 784, 1047, 784, 1047].map((from, i) => ({ from, at: i * 0.11, length: 0.3, type: 'triangle' }))),
};
