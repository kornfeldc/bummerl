/**
 * The card-placement click, generated with Web Audio (no audio files): a short band-passed noise
 * burst for the paper snap plus a soft low knock for the felt. Browsers only allow audio after a
 * user gesture, so `unlockSound` is called from the first tap or key press.
 */
export type CardSound = 'place' | 'deal' | 'sweep';

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audioContext(): AudioContext | null {
	if (context) return context;
	try {
		const Context =
			globalThis.AudioContext ??
			(globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!Context) return null;
		context = new Context();
		return context;
	} catch {
		return null;
	}
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
	if (noise) return noise;
	const length = Math.floor(ctx.sampleRate * 0.12);
	noise = ctx.createBuffer(1, length, ctx.sampleRate);
	const data = noise.getChannelData(0);
	let seed = 0x9e3779b9;
	for (let i = 0; i < length; i++) {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		data[i] = (seed / 4294967296) * 2 - 1;
	}
	return noise;
}

/** Call from a user gesture so later clicks (also the computer's) are allowed to play. */
export function unlockSound(): void {
	const ctx = audioContext();
	if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

const VOICES: Record<
	CardSound,
	{ band: number; q: number; gain: number; decay: number; knock: number }
> = {
	place: { band: 2300, q: 0.9, gain: 0.5, decay: 0.045, knock: 0.22 },
	deal: { band: 3400, q: 1.2, gain: 0.26, decay: 0.03, knock: 0.08 },
	sweep: { band: 1500, q: 0.6, gain: 0.22, decay: 0.09, knock: 0 }
};

export function playCardSound(kind: CardSound = 'place'): void {
	const ctx = audioContext();
	if (!ctx || ctx.state !== 'running') return;
	try {
		const voice = VOICES[kind];
		const now = ctx.currentTime;
		const detune = 0.92 + Math.random() * 0.16;

		const source = ctx.createBufferSource();
		source.buffer = noiseBuffer(ctx);
		const filter = ctx.createBiquadFilter();
		filter.type = 'bandpass';
		filter.frequency.value = voice.band * detune;
		filter.Q.value = voice.q;
		const gain = ctx.createGain();
		gain.gain.setValueAtTime(0.0001, now);
		gain.gain.exponentialRampToValueAtTime(voice.gain, now + 0.004);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + voice.decay);
		source.connect(filter).connect(gain).connect(ctx.destination);
		source.start(now);
		source.stop(now + voice.decay + 0.02);

		if (voice.knock > 0) {
			const osc = ctx.createOscillator();
			osc.type = 'sine';
			osc.frequency.setValueAtTime(190 * detune, now);
			osc.frequency.exponentialRampToValueAtTime(80, now + 0.05);
			const knock = ctx.createGain();
			knock.gain.setValueAtTime(0.0001, now);
			knock.gain.exponentialRampToValueAtTime(voice.knock, now + 0.003);
			knock.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
			osc.connect(knock).connect(ctx.destination);
			osc.start(now);
			osc.stop(now + 0.07);
		}
	} catch {
		// Audio is a nicety; never let it break a move.
	}
}
