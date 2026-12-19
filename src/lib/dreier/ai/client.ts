/**
 * Asks Franz or Resi for their next action, and checks the player's "Auflegen". mittel and schwer
 * run in a Web Worker so sampling and search never freeze the screen; leicht is cheap and runs
 * inline, except where a computer might lay down (the claim check is a search too). Without Worker
 * support (or if the worker fails) everything runs inline with the same code, so the same seed
 * gives the same result (unless the time budget cuts sampling short at a different point).
 */
import type { Level } from '$lib/schnapsen/match';
import { mulberry32 } from '$lib/schnapsen/random';
import { canClaimView, mayClaim } from '../claim';
import type { Action } from '../game';
import type { SeatView } from '../view';
import type { AiStanding } from './helpers';
import { chooseDreierAction } from './index';
import type { DreierRequest, DreierResponse } from './protocol';

export type { AiStanding } from './helpers';

/** How long Franz and Resi "think" before each action (about 0.9 s), so every step can be followed. */
export const COMPUTER_MOVE_DELAY_MS = 900;

interface Pending {
	resolve: (reply: DreierResponse) => void;
	reject: (error: Error) => void;
}

let workerPromise: Promise<Worker> | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function chooseInline(view: SeatView, level: Level, seed: number, standing?: AiStanding): Action {
	return chooseDreierAction(view, level, mulberry32(seed), { standing });
}

function failAll(error: Error): void {
	for (const entry of pending.values()) entry.reject(error);
	pending.clear();
}

function getWorker(): Promise<Worker> {
	workerPromise ??= import('./worker?worker')
		.then(({ default: DreierWorker }) => {
			const worker = new DreierWorker();
			worker.onmessage = (event: MessageEvent<DreierResponse>) => {
				const reply = event.data;
				const entry = pending.get(reply.id);
				if (!entry) return;
				pending.delete(reply.id);
				if ('error' in reply) entry.reject(new Error(reply.error));
				else entry.resolve(reply);
			};
			worker.onerror = (event) => {
				failAll(new Error(event.message || 'Dreier worker failed'));
				disposeDreierWorker();
			};
			return worker;
		})
		.catch((error: unknown) => {
			workerPromise = null;
			throw error;
		});
	return workerPromise;
}

/** Sends a request (without its id) to the worker and waits for the reply. */
async function ask(request: DistributiveOmit<DreierRequest, 'id'>): Promise<DreierResponse> {
	const worker = await getWorker();
	return new Promise<DreierResponse>((resolve, reject) => {
		const id = nextId++;
		pending.set(id, { resolve, reject });
		worker.postMessage({ ...request, id } as DreierRequest);
	});
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/**
 * The computer's next action for its `view`, decided with an RNG seeded by `seed`. `standing`
 * (optional, the Partie's remaining points) lets schwer say Kontra "auf Stand".
 */
export async function requestDreierAction(
	view: SeatView,
	level: Level,
	seed: number,
	standing?: AiStanding
): Promise<Action> {
	if (view.legalActions.length === 0) throw new Error(`No legal action for ${view.seat}.`);
	if ((level === 'leicht' && !mayClaim(view)) || typeof Worker === 'undefined') {
		return chooseInline(view, level, seed, standing);
	}
	try {
		const reply = await ask({ kind: 'action', view, level, seed, standing });
		if ('action' in reply) return reply.action;
		throw new Error('Unexpected reply');
	} catch {
		return chooseInline(view, level, seed, standing);
	}
}

/**
 * Whether the player, as declarer on turn, may lay down ("Auflegen"). The check runs in the worker;
 * false right away when the view cannot claim at all.
 */
export async function checkDreierClaim(view: SeatView): Promise<boolean> {
	if (!mayClaim(view)) return false;
	if (typeof Worker === 'undefined') return canClaimView(view);
	try {
		const reply = await ask({ kind: 'claim', view });
		if ('claim' in reply) return reply.claim;
		throw new Error('Unexpected reply');
	} catch {
		return canClaimView(view);
	}
}

/** Stops the worker, e.g. when leaving the table. A later request starts a new one. */
export function disposeDreierWorker(): void {
	const current = workerPromise;
	workerPromise = null;
	failAll(new Error('Dreier worker stopped'));
	current?.then((worker) => worker.terminate()).catch(() => {});
}
