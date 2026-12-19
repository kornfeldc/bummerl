import type { Level } from '$lib/schnapsen/match';
import type { Action } from '../game';
import type { SeatView } from '../view';
import type { AiStanding } from './helpers';

/**
 * Message from the page to the Dreierschnapsen computer worker: choose a computer's action, or
 * check whether the declarer of `view` may lay down ("Auflegen").
 */
export type DreierRequest =
	| {
			kind: 'action';
			id: number;
			view: SeatView;
			level: Level;
			seed: number;
			standing?: AiStanding;
	  }
	| { kind: 'claim'; id: number; view: SeatView };

/** Reply from the worker: the chosen action, the claim check, or an error message. */
export type DreierResponse =
	{ id: number; action: Action } | { id: number; claim: boolean } | { id: number; error: string };
