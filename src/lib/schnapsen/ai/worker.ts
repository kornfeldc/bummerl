/**
 * Web Worker entry for the computer players (import with Vite's `?worker` suffix). It answers each
 * `ComputerRequest` with the chosen action so the `schwer` search never blocks the page.
 */
import { mulberry32 } from '../random';
import { chooseComputerAction } from './index';
import type { ComputerRequest, ComputerResponse } from './protocol';

interface WorkerScope {
	onmessage: ((event: MessageEvent<ComputerRequest>) => void) | null;
	postMessage(message: ComputerResponse): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
	const { id, view, level, seed } = event.data;
	try {
		scope.postMessage({ id, action: chooseComputerAction(view, level, mulberry32(seed)) });
	} catch (error) {
		scope.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
	}
};
