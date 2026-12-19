import type { Action } from '../game';
import type { Level } from '../match';
import type { SeatView } from '../view';

/** Message from the page to the computer-player worker. */
export interface ComputerRequest {
	id: number;
	view: SeatView;
	level: Level;
	seed: number;
}

/** Reply from the worker: the chosen action, or an error message. */
export type ComputerResponse = { id: number; action: Action } | { id: number; error: string };
