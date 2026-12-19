import { describe, expect, it } from 'vitest';
import { commandForKey, nextAnnounceSuit } from './keys';

describe('commandForKey', () => {
	it('maps 1–5 to the cards in the order shown', () => {
		expect(commandForKey({ key: '1' })).toEqual({ type: 'play', index: 0 });
		expect(commandForKey({ key: '5' })).toEqual({ type: 'play', index: 4 });
		expect(commandForKey({ key: '6' })).toBeNull();
		expect(commandForKey({ key: '0' })).toBeNull();
	});

	it('maps up to 8 number keys at the three-player table', () => {
		expect(commandForKey({ key: '8' }, 8)).toEqual({ type: 'play', index: 7 });
		expect(commandForKey({ key: '6' }, 8)).toEqual({ type: 'play', index: 5 });
		expect(commandForKey({ key: '9' }, 8)).toBeNull();
	});

	it('maps A, T, Z, Enter and Escape regardless of case', () => {
		expect(commandForKey({ key: 'a' })).toEqual({ type: 'announce' });
		expect(commandForKey({ key: 'A' })).toEqual({ type: 'announce' });
		expect(commandForKey({ key: 't' })).toEqual({ type: 'exchange' });
		expect(commandForKey({ key: 'Z' })).toEqual({ type: 'close' });
		expect(commandForKey({ key: 'Enter' })).toEqual({ type: 'continue' });
		expect(commandForKey({ key: 'Escape' })).toEqual({ type: 'cancel' });
	});

	it('leaves browser shortcuts alone', () => {
		expect(commandForKey({ key: 'a', metaKey: true })).toBeNull();
		expect(commandForKey({ key: 'z', ctrlKey: true })).toBeNull();
		expect(commandForKey({ key: '1', altKey: true })).toBeNull();
		expect(commandForKey({ key: 'x' })).toBeNull();
	});
});

describe('nextAnnounceSuit', () => {
	it('toggles a single pair', () => {
		expect(nextAnnounceSuit(['herz'], null)).toBe('herz');
		expect(nextAnnounceSuit(['herz'], 'herz')).toBeNull();
	});

	it('cycles through several pairs and then cancels', () => {
		const pairs = ['eichel', 'herz'] as const;
		expect(nextAnnounceSuit(pairs, null)).toBe('eichel');
		expect(nextAnnounceSuit(pairs, 'eichel')).toBe('herz');
		expect(nextAnnounceSuit(pairs, 'herz')).toBeNull();
	});

	it('does nothing without a pair and restarts on a stale choice', () => {
		expect(nextAnnounceSuit([], null)).toBeNull();
		expect(nextAnnounceSuit(['gruen'], 'schelle')).toBe('gruen');
	});
});
