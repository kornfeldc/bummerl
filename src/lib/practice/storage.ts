/**
 * Device-local storage for the practice mode: one running Partie per game type (Schnapsen and
 * Dreierschnapsen, each saved after every move with its hand order), the last game choice and
 * setup, and the shared table settings. Every access is wrapped in try/catch: private windows,
 * blocked site data or a full quota must never break the game.
 */
import {
	deserializeMatch as deserializeDreierMatch,
	serializeMatch as serializeDreierMatch,
	type MatchState as DreierMatchState
} from '$lib/dreier';
import { DECK_STYLES, type DeckStyle } from '$lib/schnapsen/cards';
import {
	deserializeMatch,
	LEVELS,
	MATCH_MODES,
	serializeMatch,
	type Level,
	type MatchMode,
	type MatchSettings,
	type MatchState
} from '$lib/schnapsen/match';

export const STORAGE_KEYS = {
	match: 'bummerl:ueben:partie',
	handOrder: 'bummerl:ueben:handordnung',
	dreierMatch: 'bummerl:ueben:dreier:partie',
	dreierHandOrder: 'bummerl:ueben:dreier:handordnung',
	game: 'bummerl:ueben:spiel',
	setup: 'bummerl:ueben:auswahl',
	settings: 'bummerl:ueben:einstellungen'
} as const;

/** The two practice games: Schnapsen against Resi, Dreierschnapsen against Franz and Resi. */
export type GameType = 'schnapsen' | 'dreier';

export const GAME_TYPES: readonly GameType[] = ['schnapsen', 'dreier'];

/** The subset of `Storage` used here, so tests can pass a plain in-memory store. */
export interface StorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem(key: string): void;
}

export interface PracticeSettings {
	/** Card-placement click (Web Audio). */
	sound: boolean;
	/** Sort the hand automatically: trump first, alternating colours, Ass to Unter. */
	autoSort: boolean;
}

export const DEFAULT_SETTINGS: PracticeSettings = { sound: true, autoSort: true };

export const DEFAULT_SETUP: MatchSettings = {
	level: 'mittel',
	mode: 'bummerl',
	deck: 'doppeldeutsch'
};

export interface SavedGame {
	match: MatchState;
	handOrder: string[];
}

export interface SavedDreierGame {
	match: DreierMatchState;
	handOrder: string[];
}

function browserStorage(): StorageLike | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}

function read(key: string, store: StorageLike | null): string | null {
	try {
		return store?.getItem(key) ?? null;
	} catch {
		return null;
	}
}

function write(key: string, value: string, store: StorageLike | null): void {
	try {
		store?.setItem(key, value);
	} catch {
		// Quota or privacy settings: the game keeps running without saving.
	}
}

function remove(key: string, store: StorageLike | null): void {
	try {
		store?.removeItem(key);
	} catch {
		// Nothing to clean up if storage is unavailable.
	}
}

function readObject(key: string, store: StorageLike | null): Record<string, unknown> | null {
	const text = read(key, store);
	if (!text) return null;
	try {
		const value: unknown = JSON.parse(text);
		return typeof value === 'object' && value !== null && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: null;
	} catch {
		return null;
	}
}

function readStringList(key: string, store: StorageLike | null): string[] {
	const text = read(key, store);
	if (!text) return [];
	try {
		const value: unknown = JSON.parse(text);
		return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
	} catch {
		return [];
	}
}

/** The saved running match, or null when there is none (or it is unreadable or finished). */
export function loadSavedGame(store: StorageLike | null = browserStorage()): SavedGame | null {
	const match = deserializeMatch(read(STORAGE_KEYS.match, store));
	if (!match || match.winner !== null) return null;
	return { match, handOrder: readStringList(STORAGE_KEYS.handOrder, store) };
}

/** Saves the match after a move. A finished match is removed instead: there is nothing to resume. */
export function saveGame(
	match: MatchState,
	handOrder: readonly string[],
	store: StorageLike | null = browserStorage()
): void {
	if (match.winner !== null) {
		clearSavedGame(store);
		return;
	}
	write(STORAGE_KEYS.match, serializeMatch(match), store);
	write(STORAGE_KEYS.handOrder, JSON.stringify(handOrder), store);
}

export function saveHandOrder(
	handOrder: readonly string[],
	store: StorageLike | null = browserStorage()
): void {
	write(STORAGE_KEYS.handOrder, JSON.stringify(handOrder), store);
}

export function clearSavedGame(store: StorageLike | null = browserStorage()): void {
	remove(STORAGE_KEYS.match, store);
	remove(STORAGE_KEYS.handOrder, store);
}

/** The saved running Dreierschnapsen Partie, or null when there is none (or it is unreadable or over). */
export function loadSavedDreierGame(
	store: StorageLike | null = browserStorage()
): SavedDreierGame | null {
	const match = deserializeDreierMatch(read(STORAGE_KEYS.dreierMatch, store));
	if (!match || match.winners !== null) return null;
	return { match, handOrder: readStringList(STORAGE_KEYS.dreierHandOrder, store) };
}

/** Saves the Dreierschnapsen Partie after a move; a finished Partie is removed instead. */
export function saveDreierGame(
	match: DreierMatchState,
	handOrder: readonly string[],
	store: StorageLike | null = browserStorage()
): void {
	if (match.winners !== null) {
		clearSavedDreierGame(store);
		return;
	}
	write(STORAGE_KEYS.dreierMatch, serializeDreierMatch(match), store);
	write(STORAGE_KEYS.dreierHandOrder, JSON.stringify(handOrder), store);
}

export function saveDreierHandOrder(
	handOrder: readonly string[],
	store: StorageLike | null = browserStorage()
): void {
	write(STORAGE_KEYS.dreierHandOrder, JSON.stringify(handOrder), store);
}

export function clearSavedDreierGame(store: StorageLike | null = browserStorage()): void {
	remove(STORAGE_KEYS.dreierMatch, store);
	remove(STORAGE_KEYS.dreierHandOrder, store);
}

/** The last chosen game; Schnapsen by default. */
export function loadGameType(store: StorageLike | null = browserStorage()): GameType {
	const value = read(STORAGE_KEYS.game, store);
	return GAME_TYPES.includes(value as GameType) ? (value as GameType) : 'schnapsen';
}

export function saveGameType(game: GameType, store: StorageLike | null = browserStorage()): void {
	write(STORAGE_KEYS.game, game, store);
}

export function loadSettings(store: StorageLike | null = browserStorage()): PracticeSettings {
	const saved = readObject(STORAGE_KEYS.settings, store);
	return {
		sound: typeof saved?.sound === 'boolean' ? saved.sound : DEFAULT_SETTINGS.sound,
		autoSort: typeof saved?.autoSort === 'boolean' ? saved.autoSort : DEFAULT_SETTINGS.autoSort
	};
}

export function saveSettings(
	settings: PracticeSettings,
	store: StorageLike | null = browserStorage()
): void {
	write(
		STORAGE_KEYS.settings,
		JSON.stringify({ sound: settings.sound, autoSort: settings.autoSort }),
		store
	);
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
	return allowed.includes(value as T) ? (value as T) : fallback;
}

/** The last used setup (deck, level and match type); defaults to Mittel, Bummal, Doppeldeutsch. */
export function loadSetup(store: StorageLike | null = browserStorage()): MatchSettings {
	const saved = readObject(STORAGE_KEYS.setup, store);
	return {
		level: pick<Level>(saved?.level, LEVELS, DEFAULT_SETUP.level),
		mode: pick<MatchMode>(saved?.mode, MATCH_MODES, DEFAULT_SETUP.mode),
		deck: pick<DeckStyle>(saved?.deck, DECK_STYLES, DEFAULT_SETUP.deck)
	};
}

export function saveSetup(
	setup: MatchSettings,
	store: StorageLike | null = browserStorage()
): void {
	write(
		STORAGE_KEYS.setup,
		JSON.stringify({ level: setup.level, mode: setup.mode, deck: setup.deck }),
		store
	);
}
