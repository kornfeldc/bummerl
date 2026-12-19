/**
 * Keyboard shortcuts at the practice table: 1–5 (1–8 at the three-player table) play the cards in
 * the order shown, A announces
 * (repeated presses cycle through the pairs), T swaps the trump card, Z closes, Enter means "Weiter"
 * and Escape cancels an announcement or an armed close.
 */
import type { Suit } from '$lib/schnapsen/cards';

export type KeyCommand =
	| { type: 'play'; index: number }
	| { type: 'announce' }
	| { type: 'exchange' }
	| { type: 'close' }
	| { type: 'continue' }
	| { type: 'cancel' };

export interface KeyInput {
	key: string;
	ctrlKey?: boolean;
	metaKey?: boolean;
	altKey?: boolean;
}

/** The command for a key press, or null for keys the table does not use; `cards` number keys play cards. */
export function commandForKey(
	{ key, ctrlKey, metaKey, altKey }: KeyInput,
	cards = 5
): KeyCommand | null {
	if (ctrlKey || metaKey || altKey) return null;
	if (/^[1-9]$/.test(key) && Number(key) <= cards) return { type: 'play', index: Number(key) - 1 };
	switch (key.toLowerCase()) {
		case 'a':
			return { type: 'announce' };
		case 't':
			return { type: 'exchange' };
		case 'z':
			return { type: 'close' };
		case 'enter':
			return { type: 'continue' };
		case 'escape':
			return { type: 'cancel' };
		default:
			return null;
	}
}

/**
 * The pair to announce after pressing A: the first pair, then the next one on each press, and
 * none after the last (so A also cancels).
 */
export function nextAnnounceSuit(pairs: readonly Suit[], current: Suit | null): Suit | null {
	if (pairs.length === 0) return null;
	if (current === null) return pairs[0];
	const index = pairs.indexOf(current);
	return index === -1 ? pairs[0] : (pairs[index + 1] ?? null);
}

/** Labels for the key hints shown on large screens with a mouse. */
export const KEY_HINTS = {
	announce: 'A',
	exchange: 'T',
	close: 'Z',
	continue: 'Enter'
} as const;
