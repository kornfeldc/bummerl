/**
 * Web Worker entry for Franz and Resi (import with Vite's `?worker` suffix). It answers each
 * `DreierRequest` with the chosen action, or with the "Auflegen" check for the player, so sampling
 * and search never block the page.
 */
import { mulberry32 } from '$lib/schnapsen/random';
import { canClaimView } from '../claim';
import { chooseDreierAction } from './index';
import type { DreierRequest, DreierResponse } from './protocol';

interface WorkerScope {
	onmessage: ((event: MessageEvent<DreierRequest>) => void) | null;
	postMessage(message: DreierResponse): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
	const request = event.data;
	const { id } = request;
	try {
		if (request.kind === 'claim') {
			scope.postMessage({ id, claim: canClaimView(request.view) });
			return;
		}
		const { view, level, seed, standing } = request;
		const action = chooseDreierAction(view, level, mulberry32(seed), { standing });
		scope.postMessage({ id, action });
	} catch (error) {
		scope.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
	}
};
