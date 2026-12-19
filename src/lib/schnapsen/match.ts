/**
 * A practice match (Partie) against the computer: a single game or a Bummal counting down from 7.
 * Plain JSON-serialisable data with a `version`, saved locally after every move.
 */
import { cardKey, DECK_STYLES, isCard, type DeckStyle } from './cards';
import {
	applyAction,
	cardsInGame,
	IllegalActionError,
	newGame,
	type Action,
	type GameEvent,
	type GameState
} from './game';
import { deriveSeed, mulberry32 } from './random';
import type { GameResult } from './result';
import { otherSeat, SEATS, type Seat } from './rules';

export type MatchMode = 'single' | 'bummerl';
export type Level = 'leicht' | 'mittel' | 'schwer';

export const MATCH_MODES: readonly MatchMode[] = ['single', 'bummerl'];
export const LEVELS: readonly Level[] = ['leicht', 'mittel', 'schwer'];

/** A Bummal counts down from 7 for each side. */
export const BUMMERL_POINTS = 7;

export const MATCH_VERSION = 1;

export interface MatchSettings {
	mode: MatchMode;
	level: Level;
	deck: DeckStyle;
}

export interface MatchState extends MatchSettings {
	version: typeof MATCH_VERSION;
	/** Base seed: decides the first dealer and, via `gameSeed`, every deal. */
	seed: number;
	/** Game points each side still needs; the first to reach 0 wins the Bummal. */
	remaining: Record<Seat, number>;
	/** Results of the finished games, in order. */
	games: GameResult[];
	/** The game being played, or the last game once it is over. */
	current: GameState;
	/** Dealer of the following game (dealers alternate). */
	nextDealer: Seat;
	/** Match winner once the match is over. */
	winner: Seat | null;
	/** True when the player gave up. */
	resigned: boolean;
}

export interface MatchOutcome {
	match: MatchState;
	events: GameEvent[];
}

/** Seed of game number `index` (0-based) of a match. */
export function gameSeed(matchSeed: number, index: number): number {
	return deriveSeed(matchSeed, index + 1);
}

/** The first dealer is drawn from the match seed. */
export function firstDealer(matchSeed: number): Seat {
	return mulberry32(deriveSeed(matchSeed, 0))() < 0.5 ? 'player' : 'computer';
}

export function newMatch(settings: MatchSettings, seed: number): MatchState {
	const dealer = firstDealer(seed);
	return {
		version: MATCH_VERSION,
		mode: settings.mode,
		level: settings.level,
		deck: settings.deck,
		seed: seed >>> 0,
		remaining: { player: BUMMERL_POINTS, computer: BUMMERL_POINTS },
		games: [],
		current: newGame({ seed: gameSeed(seed, 0), dealer }),
		nextDealer: otherSeat(dealer),
		winner: null,
		resigned: false
	};
}

export function isMatchOver(match: MatchState): boolean {
	return match.winner !== null;
}

/** True when the current game is finished and the match continues ("Weiter"). */
export function canStartNextGame(match: MatchState): boolean {
	return match.winner === null && match.current.result !== null;
}

/**
 * Applies an action to the current game. When the game ends, its result is recorded, the
 * winner's remaining points count down, and the match ends after a single game or once a side
 * reaches 0 in a Bummal. Throws `IllegalActionError` for illegal actions or a finished match.
 */
export function applyMatchAction(match: MatchState, seat: Seat, action: Action): MatchOutcome {
	if (match.winner !== null) throw new IllegalActionError('gameOver', 'Die Partie ist vorbei.');
	const { state, events } = applyAction(match.current, seat, action);
	const result = state.result;
	if (!result) return { match: { ...match, current: state }, events };

	const remaining = { ...match.remaining };
	remaining[result.winner] = Math.max(0, remaining[result.winner] - result.gamePoints);
	const over = match.mode === 'single' || remaining[result.winner] === 0;
	return {
		match: {
			...match,
			current: state,
			games: [...match.games, result],
			remaining,
			winner: over ? result.winner : null
		},
		events
	};
}

/** Deals the following game; the dealer alternates. Throws unless `canStartNextGame`. */
export function nextGame(match: MatchState): MatchState {
	if (!canStartNextGame(match)) {
		throw new IllegalActionError('gameOver', 'Es gibt kein nächstes Spiel.');
	}
	const dealer = match.nextDealer;
	return {
		...match,
		current: newGame({ seed: gameSeed(match.seed, match.games.length), dealer }),
		nextDealer: otherSeat(dealer)
	};
}

/** The player gives up: the computer wins the match. A finished match is returned unchanged. */
export function resign(match: MatchState): MatchState {
	if (match.winner !== null) return match;
	return { ...match, winner: 'computer', resigned: true };
}

/** Seed for the computer's next decision; deterministic per game and move. */
export function computerSeed(match: MatchState): number {
	return deriveSeed(match.current.seed, match.current.moves);
}

/** German line for the end of the match, or null while it runs. */
export function describeMatchResult(match: MatchState): string | null {
	if (match.winner === null) return null;
	if (match.resigned) return 'Du hast aufgegeben. Der Computer gewinnt die Partie.';
	return match.winner === 'player' ? 'Du gewinnst die Partie.' : 'Der Computer gewinnt die Partie.';
}

export function serializeMatch(match: MatchState): string {
	return JSON.stringify(match);
}

function isRecordOfSeats(value: unknown, check: (v: unknown) => boolean): boolean {
	return (
		typeof value === 'object' &&
		value !== null &&
		SEATS.every((seat) => check((value as Record<string, unknown>)[seat]))
	);
}

function isPlausibleGame(value: unknown): value is GameState {
	if (typeof value !== 'object' || value === null) return false;
	const game = value as GameState;
	if (
		!isRecordOfSeats(game.hands, Array.isArray) ||
		!isRecordOfSeats(game.tricks, Array.isArray) ||
		!isRecordOfSeats(game.announcements, Array.isArray) ||
		!Array.isArray(game.talon) ||
		!SEATS.includes(game.dealer) ||
		!SEATS.includes(game.leader)
	) {
		return false;
	}
	try {
		const cards = cardsInGame(game);
		return cards.length === 20 && cards.every(isCard) && new Set(cards.map(cardKey)).size === 20;
	} catch {
		return false;
	}
}

/** Reads a saved match. Returns null for anything that is not a valid match of this version. */
export function deserializeMatch(text: string | null | undefined): MatchState | null {
	if (!text) return null;
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		return null;
	}
	if (typeof value !== 'object' || value === null) return null;
	const match = value as MatchState;
	if (
		match.version !== MATCH_VERSION ||
		!MATCH_MODES.includes(match.mode) ||
		!LEVELS.includes(match.level) ||
		!DECK_STYLES.includes(match.deck) ||
		typeof match.seed !== 'number' ||
		!isRecordOfSeats(match.remaining, (v) => typeof v === 'number') ||
		!Array.isArray(match.games) ||
		!SEATS.includes(match.nextDealer) ||
		!isPlausibleGame(match.current)
	) {
		return null;
	}
	return match;
}
