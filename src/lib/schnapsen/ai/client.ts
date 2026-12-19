/**
 * Asks the computer for its next action. `schwer` runs in a Web Worker so the endgame search never
 * freezes the screen; `leicht` and `mittel` are cheap and run inline. Without Worker support (or if
 * the worker fails) every level runs inline, with the same result for the same seed.
 */
import type { Action } from '../game';
import type { Level } from '../match';
import { mulberry32 } from '../random';
import type { SeatView } from '../view';
import { chooseComputerAction } from './index';
import type { ComputerRequest, ComputerResponse } from './protocol';

/** The pause the UI should leave before showing each computer move (spec: about 0.85 s). */
export const COMPUTER_MOVE_DELAY_MS = 850;

interface Pending {
	resolve: (action: Action) => void;
	reject: (error: Error) => void;
}

let workerPromise: Promise<Worker> | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function chooseInline(view: SeatView, level: Level, seed: number): Action {
	return chooseComputerAction(view, level, mulberry32(seed));
}

function failAll(error: Error): void {
	for (const entry of pending.values()) entry.reject(error);
	pending.clear();
}

function getWorker(): Promise<Worker> {
	workerPromise ??= import('./worker?worker')
		.then(({ default: ComputerWorker }) => {
			const worker = new ComputerWorker();
			worker.onmessage = (event: MessageEvent<ComputerResponse>) => {
				const reply = event.data;
				const entry = pending.get(reply.id);
				if (!entry) return;
				pending.delete(reply.id);
				if ('action' in reply) entry.resolve(reply.action);
				else entry.reject(new Error(reply.error));
			};
			worker.onerror = (event) => {
				failAll(new Error(event.message || 'Computer worker failed'));
				disposeComputerWorker();
			};
			return worker;
		})
		.catch((error: unknown) => {
			workerPromise = null;
			throw error;
		});
	return workerPromise;
}

/** The computer's next action for its `view`, decided with an RNG seeded by `seed`. */
export async function requestComputerAction(
	view: SeatView,
	level: Level,
	seed: number
): Promise<Action> {
	if (level !== 'schwer' || typeof Worker === 'undefined') return chooseInline(view, level, seed);
	try {
		const worker = await getWorker();
		return await new Promise<Action>((resolve, reject) => {
			const id = nextId++;
			pending.set(id, { resolve, reject });
			const request: ComputerRequest = { id, view, level, seed };
			worker.postMessage(request);
		});
	} catch {
		return chooseInline(view, level, seed);
	}
}

/** Stops the worker, e.g. when leaving the practice screen. A later request starts a new one. */
export function disposeComputerWorker(): void {
	const current = workerPromise;
	workerPromise = null;
	failAll(new Error('Computer worker stopped'));
	current?.then((worker) => worker.terminate()).catch(() => {});
}
