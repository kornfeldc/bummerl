import { describe, expect, it } from 'vitest';
import {
	applyMatchAction,
	legalActions,
	newMatch as newDreierMatch,
	resign as resignDreier,
	serializeMatch as serializeDreierMatch
} from '$lib/dreier';
import { newMatch, resign, serializeMatch } from '$lib/schnapsen/match';
import {
	clearSavedDreierGame,
	clearSavedGame,
	DEFAULT_SETTINGS,
	DEFAULT_SETUP,
	loadGameType,
	loadSavedDreierGame,
	loadSavedGame,
	loadSettings,
	loadSetup,
	saveDreierGame,
	saveDreierHandOrder,
	saveGame,
	saveGameType,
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

describe('saved Partie per game type', () => {
	const dreierMatch = (seed: number) => {
		const match = newDreierMatch(settings, seed);
		const vorhand = match.current.turn!;
		// One move, so the saved Partie has a log to replay.
		return applyMatchAction(match, vorhand, legalActions(match.current, vorhand)[0]).match;
	};

	it('keeps a Schnapsen and a Dreierschnapsen Partie side by side', () => {
		const store = memoryStore();
		const two = newMatch(settings, 42);
		const three = dreierMatch(5);
		saveGame(two, ['herz-A'], store);
		saveDreierGame(three, ['eichel-K', 'gruen-U'], store);

		expect(loadSavedGame(store)?.match).toEqual(two);
		expect(loadSavedGame(store)?.handOrder).toEqual(['herz-A']);
		expect(loadSavedDreierGame(store)?.match).toEqual(three);
		expect(loadSavedDreierGame(store)?.handOrder).toEqual(['eichel-K', 'gruen-U']);
		expect(store.data.get(STORAGE_KEYS.dreierMatch)).toBe(serializeDreierMatch(three));

		saveDreierHandOrder(['gruen-U'], store);
		expect(loadSavedDreierGame(store)?.handOrder).toEqual(['gruen-U']);
		// The two-player keys are untouched.
		expect(store.data.get(STORAGE_KEYS.match)).toBe(serializeMatch(two));
		expect(STORAGE_KEYS.match).toBe('bummerl:ueben:partie');
		expect(STORAGE_KEYS.handOrder).toBe('bummerl:ueben:handordnung');
	});

	it('removes a finished Dreierschnapsen Partie and clears only its own keys', () => {
		const store = memoryStore();
		saveGame(newMatch(settings, 1), [], store);
		const three = dreierMatch(9);
		saveDreierGame(three, [], store);
		saveDreierGame(resignDreier(three), [], store);
		expect(store.data.has(STORAGE_KEYS.dreierMatch)).toBe(false);
		expect(loadSavedDreierGame(store)).toBeNull();
		expect(loadSavedGame(store)).not.toBeNull();

		saveDreierGame(three, ['herz-A'], store);
		clearSavedDreierGame(store);
		expect(loadSavedDreierGame(store)).toBeNull();
		expect(loadSavedGame(store)).not.toBeNull();
	});

	it('does not read one game type as the other', () => {
		const store = memoryStore({
			[STORAGE_KEYS.match]: serializeDreierMatch(dreierMatch(3)),
			[STORAGE_KEYS.dreierMatch]: serializeMatch(newMatch(settings, 3))
		});
		expect(loadSavedGame(store)).toBeNull();
		expect(loadSavedDreierGame(store)).toBeNull();
	});

	it('remembers the last game choice, Schnapsen by default', () => {
		const store = memoryStore();
		expect(loadGameType(store)).toBe('schnapsen');
		saveGameType('dreier', store);
		expect(loadGameType(store)).toBe('dreier');
		store.setItem(STORAGE_KEYS.game, 'poker');
		expect(loadGameType(store)).toBe('schnapsen');
		expect(loadGameType(brokenStore)).toBe('schnapsen');
		expect(() => saveGameType('dreier', brokenStore)).not.toThrow();
		expect(loadSavedDreierGame(brokenStore)).toBeNull();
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
