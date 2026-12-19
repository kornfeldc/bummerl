/**
 * A Dreierschnapsen Partie against Franz and Resi: a single game or a Bummal counting down from 24.
 * Plain JSON-serialisable data with a `version`, saved locally after every move. A saved match is
 * validated by replaying the current game's action log from its seed.
 */
import { DECK_STYLES, isCard, type DeckStyle } from '$lib/schnapsen/cards';
import { LEVELS, MATCH_MODES, type Level, type MatchMode } from '$lib/schnapsen/match';
import { deriveSeed, mulberry32, randomInt } from '$lib/schnapsen/random';
import {
	applyAction,
	IllegalActionError,
	newGame,
	RESULT_REASONS,
	type Action,
	type GameEvent,
	type GameResult,
	type GameState
} from './game';
import { CONTRACTS, isContractId, isSeat, nextSeat, SEAT_NAMES, SEATS, type Seat } from './rules';

export { LEVELS, MATCH_MODES, type Level, type MatchMode };

/** Every player starts a Bummal at 24 and counts down. */
export const BUMMAL_POINTS = 24;

export const MATCH_VERSION = 1;

export interface MatchSettings {
	level: Level;
	mode: MatchMode;
	deck: DeckStyle;
}

/** An action applied to the current game, kept for replaying a saved match. */
export interface LoggedAction {
	seat: Seat;
	action: Action;
}

export interface MatchState extends MatchSettings {
	version: typeof MATCH_VERSION;
	/** Base seed: decides the first dealer and, via `gameSeed`, every deal. */
	seed: number;
	/** Points each seat still has (from 24, never below 0). */
	remaining: Record<Seat, number>;
	/** Results of the finished games, in order. */
	games: GameResult[];
	/** The game being played, or the last game once it is over. */
	current: GameState;
	/** The actions of the current game, in order. */
	log: LoggedAction[];
	/** Null while the Partie runs; then its winners (two are possible). */
	winners: Seat[] | null;
	/** Bummal per seat once a Bummal Partie is over: 1, 2 (Schneider) or 4 (Retourschneider) per non-winner. */
	bummal: Record<Seat, number>;
	/** True when the player gave up. */
	resigned: boolean;
}

export interface MatchOutcome {
	match: MatchState;
	events: GameEvent[];
}

const perSeat = (value: number): Record<Seat, number> => ({
	player: value,
	franz: value,
	resi: value
});

/** Seed of game number `index` (0-based) of a match. */
export function gameSeed(matchSeed: number, index: number): number {
	return deriveSeed(matchSeed, index + 1);
}

/** The first dealer is drawn from the match seed. */
export function firstDealer(matchSeed: number): Seat {
	return SEATS[randomInt(mulberry32(deriveSeed(matchSeed, 0)), SEATS.length)];
}

/** Dealer of game number `index`: the deal passes clockwise. */
export function dealerOfGame(matchSeed: number, index: number): Seat {
	let dealer = firstDealer(matchSeed);
	for (let i = 0; i < index % SEATS.length; i++) dealer = nextSeat(dealer);
	return dealer;
}

/** Starts a Partie; the first game is dealt and waits for Vorhand's trump. */
export function newMatch(settings: MatchSettings, seed: number): MatchState {
	return {
		version: MATCH_VERSION,
		level: settings.level,
		mode: settings.mode,
		deck: settings.deck,
		seed: seed >>> 0,
		remaining: perSeat(BUMMAL_POINTS),
		games: [],
		current: newGame({ seed: gameSeed(seed, 0), dealer: firstDealer(seed) }),
		log: [],
		winners: null,
		bummal: perSeat(0),
		resigned: false
	};
}

export function isMatchOver(match: MatchState): boolean {
	return match.winners !== null;
}

/** True when the current game is finished and the Partie continues ("Weiter"). */
export function canStartNextGame(match: MatchState): boolean {
	return match.winners === null && match.current.result !== null;
}

/** Remaining points after `games`: 24 minus the written points, never below 0. */
export function remainingAfter(games: readonly GameResult[]): Record<Seat, number> {
	const remaining = perSeat(BUMMAL_POINTS);
	for (const game of games) {
		for (const seat of SEATS) remaining[seat] = Math.max(0, remaining[seat] - game.written[seat]);
	}
	return remaining;
}

function hasWritten(games: readonly GameResult[], seat: Seat): boolean {
	return games.some((game) => game.written[seat] > 0);
}

/**
 * Bummal for each non-winner of a finished Bummal: 4 (Retourschneider) when a winner stood at 24
 * before the final game and both others at 1; else 2 (Schneider) when he wrote nothing; else 1.
 */
function bummalFor(winners: readonly Seat[], games: readonly GameResult[]): Record<Seat, number> {
	const before = remainingAfter(games.slice(0, -1));
	const retour = winners.some(
		(winner) =>
			before[winner] === BUMMAL_POINTS &&
			SEATS.every((seat) => seat === winner || before[seat] === 1)
	);
	const bummal = perSeat(0);
	for (const seat of SEATS) {
		if (winners.includes(seat)) continue;
		bummal[seat] = retour ? 4 : hasWritten(games, seat) ? 1 : 2;
	}
	return bummal;
}

export type Standing = Pick<MatchState, 'remaining' | 'winners' | 'bummal'>;

/** Remaining points, winners (null while the Partie runs) and Bummal after `games`, without resignation. */
export function standingAfter(mode: MatchMode, games: readonly GameResult[]): Standing {
	const remaining = remainingAfter(games);
	const last = games.at(-1);
	if (!last) return { remaining, winners: null, bummal: perSeat(0) };
	if (mode === 'single') return { remaining, winners: [...last.winners], bummal: perSeat(0) };
	const winners = SEATS.filter((seat) => remaining[seat] <= 0);
	if (winners.length === 0) return { remaining, winners: null, bummal: perSeat(0) };
	return { remaining, winners, bummal: bummalFor(winners, games) };
}

/** Standing after the player resigns: the computer(s) with the fewest remaining points win. */
function resignedStanding(mode: MatchMode, games: readonly GameResult[]): Standing {
	const remaining = remainingAfter(games);
	const computers: Seat[] = ['franz', 'resi'];
	const fewest = Math.min(...computers.map((seat) => remaining[seat]));
	const winners = computers.filter((seat) => remaining[seat] === fewest);
	const bummal = perSeat(0);
	if (mode === 'bummerl') {
		for (const seat of SEATS) {
			if (!winners.includes(seat)) bummal[seat] = hasWritten(games, seat) ? 1 : 2;
		}
	}
	return { remaining, winners, bummal };
}

/** A clean copy of an action with only its own fields (for the log). */
function plainAction(action: Action): Action {
	switch (action.type) {
		case 'chooseTrump':
			return { type: action.type, suit: action.suit };
		case 'bid':
			return { type: action.type, contract: action.contract, withoutTalon: action.withoutTalon };
		case 'discard':
			return {
				type: action.type,
				cards: [
					{ suit: action.cards[0].suit, rank: action.cards[0].rank },
					{ suit: action.cards[1].suit, rank: action.cards[1].rank }
				]
			};
		case 'raise':
			return { type: action.type, contract: action.contract };
		case 'play': {
			const card = { suit: action.card.suit, rank: action.card.rank };
			return action.announce ? { type: 'play', card, announce: true } : { type: 'play', card };
		}
		default:
			return { type: action.type };
	}
}

/**
 * Applies an action to the current game. When the game ends, its result is recorded, the written
 * points count down, and the Partie ends after a single game or once a seat reaches 0.
 * Throws `IllegalActionError` for illegal actions or a finished Partie.
 */
export function applyMatchAction(match: MatchState, seat: Seat, action: Action): MatchOutcome {
	if (match.winners !== null) throw new IllegalActionError('gameOver', 'Die Partie ist vorbei.');
	const { state, events } = applyAction(match.current, seat, action);
	const log = [...match.log, { seat, action: plainAction(action) }];
	if (!state.result) return { match: { ...match, current: state, log }, events };
	const games = [...match.games, state.result];
	return {
		match: { ...match, current: state, log, games, ...standingAfter(match.mode, games) },
		events
	};
}

/** Deals the following game; the deal passes clockwise. Throws unless `canStartNextGame`. */
export function nextGame(match: MatchState): MatchState {
	if (!canStartNextGame(match)) {
		throw new IllegalActionError('gameOver', 'Es gibt kein nächstes Spiel.');
	}
	const index = match.games.length;
	return {
		...match,
		current: newGame({ seed: gameSeed(match.seed, index), dealer: nextSeat(match.current.dealer) }),
		log: []
	};
}

/**
 * The player gives up and counts as a non-winner; the computer(s) with the fewest remaining
 * points win. A finished Partie is returned unchanged.
 */
export function resign(match: MatchState): MatchState {
	if (match.winners !== null) return match;
	return { ...match, ...resignedStanding(match.mode, match.games), resigned: true };
}

/** Seed for a computer's next decision; deterministic per game, move and seat. */
export function computerSeed(match: MatchState, seat: Seat): number {
	const move = deriveSeed(match.current.seed, match.current.moves);
	return deriveSeed(move, SEATS.indexOf(seat) + 1);
}

// German texts ---------------------------------------------------------------------------------

/** "1 Punkt", "9 Punkte". */
export function pointsLabel(points: number): string {
	return points === 1 ? '1 Punkt' : `${points} Punkte`;
}

/** Verb form for a seat: `du` for the player, `er` for Franz and Resi. */
const conj = (seat: Seat, du: string, er: string) => (seat === 'player' ? du : er);

/** "Franz und Resi", "Du und Resi" (the player first). */
function pairName(seats: readonly Seat[]): string {
	const sorted = [...seats].sort((a, b) => SEATS.indexOf(a) - SEATS.indexOf(b));
	return sorted.map((seat) => SEAT_NAMES[seat]).join(' und ');
}

/** Subject plus verb for one or two seats, e.g. "Resi hat", "Du hast", "Du und Resi habt", "Franz und Resi haben". */
function subject(
	seats: readonly Seat[],
	forms: { du: string; er: string; ihr: string; sie: string }
) {
	if (seats.length === 1) return `${SEAT_NAMES[seats[0]]} ${conj(seats[0], forms.du, forms.er)}`;
	return `${pairName(seats)} ${seats.includes('player') ? forms.ihr : forms.sie}`;
}

const HABEN = { du: 'hast', er: 'hat', ihr: 'habt', sie: 'haben' };
const SCHREIBEN = { du: 'schreibst', er: 'schreibt', ihr: 'schreibt', sie: 'schreiben' };
const GEWINNEN = { du: 'gewinnst', er: 'gewinnt', ihr: 'gewinnt', sie: 'gewinnen' };

/** Why the game ended, as a German sentence without the final period. */
function reasonText(result: GameResult): string {
	const declarer = subject([result.declarer], HABEN);
	const decider = subject([result.trickBy ?? result.declarer], HABEN);
	switch (result.reason) {
		case 'reached66':
			return `${result.won ? declarer : subject(result.defenders, HABEN)} 66 Augen erreicht`;
		case 'lastTrick':
			return `${decider} den letzten Stich gemacht`;
		case 'defenderTrick':
		case 'declarerTrick':
			return `${decider} einen Stich gemacht`;
		case 'allTricks':
			return `${declarer} alle Stiche gemacht`;
		case 'noTricks':
			return `${declarer} keinen Stich gemacht`;
		case 'schnapser66':
			return `${declarer} 66 Augen erreicht`;
		case 'schnapser20':
			return `${declarer} drei Stiche und einen Zwanziger`;
		case 'schnapser40':
			return `${declarer} zwei Stiche und einen Vierziger`;
		case 'schnapserFailed':
			return `${declarer} in vier Stichen nicht gewonnen`;
		case 'instant':
			return result.contract === 'herrenschnapser'
				? `${declarer} alle fünf Atout und ein Ass`
				: `${declarer} alle fünf Karten einer Farbe und ein Ass`;
		case 'ringerlMissing':
			return result.contract === 'herrenschnapser'
				? 'Keine fünf Atout'
				: 'Keine fünf Karten einer Farbe';
		case 'claimed':
			return `${declarer} aufgelegt`;
	}
}

function baseValueText(result: GameResult): string {
	if (result.contract !== 'normal') return `${CONTRACTS[result.contract].name} ${result.baseValue}`;
	if (result.reason === 'lastTrick') return 'Normalspiel 1 (letzter Stich)';
	if (result.baseValue === 3) return 'Normalspiel 3 (kein Stich)';
	if (result.baseValue === 2) return 'Normalspiel 2 (unter 33 Augen)';
	return 'Normalspiel 1';
}

export interface ResultDescription {
	/** e.g. "Resi gewinnt den Gang: 9 Punkte", "Du verlierst den Bettler: 4 Punkte". */
	headline: string;
	/** e.g. "Franz hat einen Stich gemacht". */
	reason: string;
	/** The value with its parts, e.g. "Gang 9 · ohne Talon +1 · Kontra ×2 = 20 Punkte". */
	value: string;
	/** Who writes, e.g. "Resi schreibt 9 Punkte", "Franz und Resi schreiben je 4 Punkte". */
	written: string;
}

/** German texts for the result sheet of a game. */
export function describeResult(result: GameResult): ResultDescription {
	const declarer = result.declarer;
	const verb = result.won
		? conj(declarer, 'gewinnst', 'gewinnt')
		: conj(declarer, 'verlierst', 'verliert');
	const title = `${SEAT_NAMES[declarer]} ${verb} ${CONTRACTS[result.contract].accusative}`;
	const parts = [baseValueText(result)];
	if (result.talonBonus) parts.push('ohne Talon +1');
	if (result.multiplier === 2) parts.push('Kontra ×2');
	if (result.multiplier === 4) parts.push('Kontra und Re ×4');
	const each = result.winners.length > 1 ? 'je ' : '';
	return {
		headline: `${title}: ${pointsLabel(result.value)}`,
		reason: reasonText(result),
		value: `${parts.join(' · ')} = ${pointsLabel(result.value)}`,
		written: `${subject(result.winners, SCHREIBEN)} ${each}${pointsLabel(result.value)}`
	};
}

/**
 * One German line, e.g. "Du verlierst den Bettler – du hast einen Stich gemacht" or
 * "Franz verliert das Farbenringerl – keine fünf Karten einer Farbe".
 */
export function describeResultLine(result: GameResult): string {
	const { headline, reason } = describeResult(result);
	const title = headline.slice(0, headline.lastIndexOf(':'));
	const startsWithName = /^(Franz|Resi)\b/.test(reason);
	return `${title} – ${startsWithName ? reason : reason[0].toLowerCase() + reason.slice(1)}`;
}

/** German name of a Bummal count: "Bummal", "Schneider", "Retourschneider". */
export function bummalName(count: number): string {
	if (count === 4) return 'Retourschneider';
	return count === 2 ? 'Schneider' : 'Bummal';
}

/** German line for the end of the Partie, or null while it runs. */
export function describeMatchResult(match: MatchState): string | null {
	if (match.winners === null) return null;
	const won = `${subject(match.winners, GEWINNEN)} die Partie.`;
	return match.resigned ? `Du hast aufgegeben. ${won}` : won;
}

// Serialisation --------------------------------------------------------------------------------

export function serializeMatch(match: MatchState): string {
	return JSON.stringify(match);
}

/** Structural equality of JSON-like values; keys holding `undefined` count as missing. */
function deepEqual(a: unknown, b: unknown): boolean {
	if (a === b) return true;
	if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
	if (Array.isArray(a) !== Array.isArray(b)) return false;
	const keys = (value: object) =>
		Object.keys(value).filter((key) => (value as Record<string, unknown>)[key] !== undefined);
	const ka = keys(a);
	const kb = keys(b);
	if (ka.length !== kb.length) return false;
	return ka.every((key) =>
		deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
	);
}

const isCount = (value: unknown): value is number =>
	typeof value === 'number' && Number.isInteger(value) && value >= 0;

function isSeatOrNull(value: unknown): value is Seat | null {
	return value === null || isSeat(value);
}

/** Checks a recorded result for internal consistency (value, writers, Kontra). */
export function isValidResult(value: unknown): value is GameResult {
	if (typeof value !== 'object' || value === null) return false;
	const r = value as GameResult;
	if (!isSeat(r.declarer) || !isContractId(r.contract)) return false;
	const first = nextSeat(r.declarer);
	const defenders = [first, nextSeat(first)];
	const multiplier = r.reBy !== null ? 4 : r.kontraBy !== null ? 2 : 1;
	const base = r.contract === 'normal' ? [1, 2, 3] : [CONTRACTS[r.contract].value];
	const winners = r.won ? [r.declarer] : defenders;
	return (
		deepEqual(r.defenders, defenders) &&
		typeof r.withoutTalon === 'boolean' &&
		typeof r.won === 'boolean' &&
		typeof r.byAnnouncement === 'boolean' &&
		RESULT_REASONS.includes(r.reason) &&
		isSeatOrNull(r.trickBy) &&
		(r.kontraBy === null || defenders.includes(r.kontraBy)) &&
		(r.reBy === null || (r.reBy === r.declarer && r.kontraBy !== null)) &&
		r.multiplier === multiplier &&
		base.includes(r.baseValue) &&
		r.talonBonus === (r.withoutTalon ? 1 : 0) &&
		r.value === (r.baseValue + r.talonBonus) * r.multiplier &&
		deepEqual(r.winners, winners) &&
		typeof r.written === 'object' &&
		r.written !== null &&
		SEATS.every((seat) => r.written[seat] === (winners.includes(seat) ? r.value : 0)) &&
		isCount(r.augen?.declarer) &&
		isCount(r.augen?.defenders) &&
		isCount(r.tricks?.declarer) &&
		isCount(r.tricks?.defenders) &&
		r.tricks.declarer + r.tricks.defenders <= 6 &&
		(r.instantHand === null || (Array.isArray(r.instantHand) && r.instantHand.every(isCard)))
	);
}

/** Replays the current game's log from its seed; null when an action is illegal. */
function replayCurrent(match: MatchState, index: number): GameState | null {
	if (!Array.isArray(match.log) || match.log.length > 500) return null;
	let state = newGame({
		seed: gameSeed(match.seed, index),
		dealer: dealerOfGame(match.seed, index)
	});
	try {
		for (const entry of match.log) {
			if (typeof entry !== 'object' || entry === null || !isSeat(entry.seat)) return null;
			state = applyAction(state, entry.seat, entry.action).state;
		}
	} catch {
		return null;
	}
	return state;
}

/** True when the games, the current game and the standing fit together. */
function isConsistent(match: MatchState): boolean {
	const { games } = match;
	if (!Array.isArray(games) || !games.every(isValidResult)) return false;
	// The Partie must not have ended before its last recorded game.
	for (let k = 1; k < games.length; k++) {
		if (standingAfter(match.mode, games.slice(0, k)).winners !== null) return false;
	}
	const current = match.current as GameState | null;
	if (typeof current !== 'object' || current === null) return false;
	const done = current.result !== null && current.result !== undefined;
	const index = done ? games.length - 1 : games.length;
	if (index < 0) return false;
	const replayed = replayCurrent(match, index);
	if (!replayed || !deepEqual(replayed, current)) return false;
	if (done && !deepEqual(games[index], replayed.result)) return false;
	if (match.resigned && standingAfter(match.mode, games).winners !== null) return false;
	const expected = match.resigned
		? resignedStanding(match.mode, games)
		: standingAfter(match.mode, games);
	return (
		deepEqual(match.remaining, expected.remaining) &&
		deepEqual(match.winners, expected.winners) &&
		deepEqual(match.bummal, expected.bummal)
	);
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
		match.seed !== match.seed >>> 0 ||
		typeof match.resigned !== 'boolean'
	) {
		return null;
	}
	try {
		return isConsistent(match) ? match : null;
	} catch {
		return null;
	}
}
