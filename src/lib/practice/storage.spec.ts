import { describe, expect, it } from 'vitest';
import { newMatch, resign, serializeMatch } from '$lib/schnapsen/match';
import {
	clearSavedGame,
	DEFAULT_SETTINGS,
	DEFAULT_SETUP,
	loadSavedGame,
	loadSettings,
	loadSetup,
	saveGame,
	saveHandOrder,
	saveSettings,
	saveSetup,
	STORAGE_KEYS,
	type StorageLike
} from './storage';

function memoryStore(initial: Record<string, string> = {}): StorageLike & {
	data: Map<string, string>;
} {
	const data = new Map(Object.entries(initial));
	return {
		data,
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key)
	};
}

const brokenStore: StorageLike = {
	getItem: () => {
		throw new Error('SecurityError');
	},
	setItem: () => {
		throw new Error('QuotaExceededError');
	},
	removeItem: () => {
		throw new Error('SecurityError');
	}
};

const settings = { mode: 'bummerl', level: 'schwer', deck: 'franzoesisch' } as const;

describe('saved match', () => {
	it('round-trips the match and the hand order', () => {
		const store = memoryStore();
		const match = newMatch(settings, 42);
		saveGame(match, ['herz-A', 'gruen-U'], store);

		const saved = loadSavedGame(store);
		expect(saved?.match).toEqual(match);
		expect(saved?.handOrder).toEqual(['herz-A', 'gruen-U']);
	});

	it('removes the saved match once it is over', () => {
		const store = memoryStore();
		const match = newMatch(settings, 7);
		saveGame(match, [], store);
		saveGame(resign(match), [], store);

		expect(store.data.has(STORAGE_KEYS.match)).toBe(false);
		expect(loadSavedGame(store)).toBeNull();
	});

	it('ignores corrupt or foreign data', () => {
		expect(loadSavedGame(memoryStore({ [STORAGE_KEYS.match]: '{not json' }))).toBeNull();
		expect(loadSavedGame(memoryStore({ [STORAGE_KEYS.match]: '{"version":99}' }))).toBeNull();
		const store = memoryStore({
			[STORAGE_KEYS.match]: serializeMatch(newMatch(settings, 3)),
			[STORAGE_KEYS.handOrder]: '{"a":1}'
		});
		expect(loadSavedGame(store)?.handOrder).toEqual([]);
	});

	it('keeps only string keys from a saved hand order', () => {
		const store = memoryStore({ [STORAGE_KEYS.match]: serializeMatch(newMatch(settings, 3)) });
		store.setItem(STORAGE_KEYS.handOrder, JSON.stringify(['herz-A', 4, null]));
		expect(loadSavedGame(store)?.handOrder).toEqual(['herz-A']);
		saveHandOrder(['eichel-K'], store);
		expect(loadSavedGame(store)?.handOrder).toEqual(['eichel-K']);
	});

	it('clears match and hand order', () => {
		const store = memoryStore();
		saveGame(newMatch(settings, 9), ['herz-A'], store);
		clearSavedGame(store);
		expect(store.data.size).toBe(0);
	});
});

describe('settings and setup', () => {
	it('defaults to sound on and automatic sorting', () => {
		expect(loadSettings(memoryStore())).toEqual(DEFAULT_SETTINGS);
		expect(DEFAULT_SETTINGS).toEqual({ sound: true, autoSort: true });
	});

	it('remembers settings per device and repairs invalid values', () => {
		const store = memoryStore();
		saveSettings({ sound: false, autoSort: true }, store);
		expect(loadSettings(store)).toEqual({ sound: false, autoSort: true });

		store.setItem(STORAGE_KEYS.settings, JSON.stringify({ sound: 'ja', autoSort: false }));
		expect(loadSettings(store)).toEqual({ sound: true, autoSort: false });
	});

	it('preselects the last used setup, with Mittel and Bummal as defaults', () => {
		const store = memoryStore();
		expect(loadSetup(store)).toEqual(DEFAULT_SETUP);
		expect(DEFAULT_SETUP).toEqual({ level: 'mittel', mode: 'bummerl', deck: 'doppeldeutsch' });

		saveSetup(settings, store);
		expect(loadSetup(store)).toEqual(settings);

		store.setItem(STORAGE_KEYS.setup, JSON.stringify({ level: 'profi', deck: 'franzoesisch' }));
		expect(loadSetup(store)).toEqual({ level: 'mittel', mode: 'bummerl', deck: 'franzoesisch' });
	});

	it('never throws when storage is unavailable', () => {
		expect(() => saveGame(newMatch(settings, 1), [], brokenStore)).not.toThrow();
		expect(() => saveSettings(DEFAULT_SETTINGS, brokenStore)).not.toThrow();
		expect(() => saveSetup(DEFAULT_SETUP, brokenStore)).not.toThrow();
		expect(() => clearSavedGame(brokenStore)).not.toThrow();
		expect(loadSavedGame(brokenStore)).toBeNull();
		expect(loadSettings(brokenStore)).toEqual(DEFAULT_SETTINGS);
		expect(loadSetup(brokenStore)).toEqual(DEFAULT_SETUP);
		expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
	});
});
