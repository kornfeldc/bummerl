import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardKey, cardPoints } from '$lib/schnapsen/cards';
import { deriveSeed, mulberry32, randomInt, type Rng } from '$lib/schnapsen/random';
import {
	applyAction,
	cardsInGame,
	isLegalAction,
	legalActions,
	newGame,
	openingEvents,
	type Action,
	type GameEvent,
	type GameResult,
	type GameState,
	type ResultReason
} from './game';
import {
	applyMatchAction,
	isMatchOver,
	newMatch,
	nextGame,
	remainingAfter,
	type MatchState
} from './match';
import {
	CONTRACTS,
	hasFullSuit,
	SCHNEIDER_LIMIT,
	SEATS,
	sumPoints,
	TARGET_POINTS,
	type ContractId,
	type Seat
} from './rules';
import { viewFor } from './view';

/** A random legal action; passes and keeps more often so every contract shows up. */
function chooseAction(state: GameState, seat: Seat, rng: Rng): Action {
	const actions = legalActions(state, seat);
	const pass = actions.find((a) => a.type === 'pass' || a.type === 'keep');
	if (pass && rng() < 0.6) return pass;
	return actions[randomInt(rng, actions.length)];
}

/** Augen of the declarer's side and the defenders' side, recomputed from the final tricks. */
function recount(state: GameState, declarer: Seat) {
	const side = (seat: Seat) => (seat === declarer ? 'declarer' : 'defenders');
	const augen = { declarer: 0, defenders: 0 };
	const tricks = { declarer: 0, defenders: 0 };
	const announced = { declarer: 0, defenders: 0 };
	for (const seat of SEATS) {
		for (const trick of state.tricks[seat]) {
			tricks[side(seat)] += 1;
			augen[side(seat)] += sumPoints(trick.cards.map((p) => p.card));
		}
		for (const a of state.announcements[seat]) announced[side(seat)] += a.points;
	}
	if (tricks.declarer > 0) augen.declarer += announced.declarer;
	if (tricks.defenders > 0) augen.defenders += announced.defenders;
	return { augen, tricks };
}

const GOAL_REASONS: Record<string, ResultReason[]> = {
	sixtySix: ['reached66', 'lastTrick'],
	noTricks: ['declarerTrick', 'noTricks'],
	allTricks: ['defenderTrick', 'allTricks', 'instant', 'ringerlMissing'],
	schnapser: ['defenderTrick', 'schnapser66', 'schnapser20', 'schnapser40', 'schnapserFailed']
};

const WINNING: ResultReason[] = [
	'allTricks',
	'noTricks',
	'schnapser66',
	'schnapser20',
	'schnapser40',
	'instant'
];

/** Checks a result against the rules, independently of the engine's bookkeeping. */
function checkResult(state: GameState, result: GameResult): void {
	const contract = CONTRACTS[result.contract];
	const { augen, tricks } = recount(state, result.declarer);
	expect(GOAL_REASONS[contract.goal]).toContain(result.reason);
	expect(result.augen).toEqual(augen);
	expect(result.tricks).toEqual(tricks);
	expect(result.multiplier).toBe(result.reBy ? 4 : result.kontraBy ? 2 : 1);
	if (!contract.kontra) expect(result.multiplier).toBe(1);

	const loser = result.won ? 'defenders' : 'declarer';
	const winner = result.won ? 'declarer' : 'defenders';
	let base = contract.value;
	if (contract.goal === 'sixtySix') {
		if (result.reason === 'lastTrick') base = 1;
		else if (tricks[loser] === 0) base = 3;
		else base = augen[loser] < SCHNEIDER_LIMIT ? 2 : 1;
	}
	expect(result.baseValue).toBe(base);
	expect(result.value).toBe((base + (result.withoutTalon ? 1 : 0)) * result.multiplier);
	for (const seat of SEATS) {
		const writes = result.won ? seat === result.declarer : seat !== result.declarer;
		expect(result.written[seat]).toBe(writes ? result.value : 0);
	}

	switch (result.reason) {
		case 'reached66':
			expect(augen[winner]).toBeGreaterThanOrEqual(TARGET_POINTS);
			expect(augen[loser]).toBeLessThan(TARGET_POINTS);
			break;
		case 'lastTrick':
			expect(state.trickCount).toBe(6);
			expect(Math.max(augen.declarer, augen.defenders)).toBeLessThan(TARGET_POINTS);
			expect(result.trickBy === result.declarer).toBe(result.won);
			break;
		case 'allTricks':
			expect(tricks).toEqual({ declarer: 6, defenders: 0 });
			break;
		case 'noTricks':
			expect(tricks).toEqual({ declarer: 0, defenders: 6 });
			break;
		case 'declarerTrick':
			expect(tricks.declarer).toBe(1);
			break;
		case 'defenderTrick':
			expect(tricks.defenders).toBe(1);
			break;
		case 'schnapserFailed':
			expect(tricks).toEqual({ declarer: 4, defenders: 0 });
			break;
		case 'schnapser66':
			expect(augen.declarer).toBeGreaterThanOrEqual(TARGET_POINTS);
			break;
		case 'instant':
		case 'ringerlMissing':
			expect(state.trickCount).toBe(0);
			break;
	}
	if (contract.needsFullSuit !== null) {
		// The declarer's six cards when play started: his hand plus the cards he played since.
		const played = SEATS.flatMap((s) => state.tricks[s])
			.flatMap((t) => t.cards)
			.concat(state.trick)
			.filter((p) => p.seat === result.declarer)
			.map((p) => p.card);
		const six = [...state.hands[result.declarer], ...played];
		expect(six).toHaveLength(6);
		expect(hasFullSuit(six, contract.needsFullSuit, state.trump)).toBe(
			result.reason !== 'ringerlMissing'
		);
	}
	expect(result.won).toBe(
		WINNING.includes(result.reason) ||
			(contract.goal === 'sixtySix' &&
				(result.reason === 'reached66'
					? augen.declarer >= TARGET_POINTS
					: result.trickBy === result.declarer))
	);
	// Every card is accounted for; the dead cards (talon or discards) count for nobody.
	const inPlay =
		sumPoints(SEATS.flatMap((s) => state.hands[s])) +
		sumPoints([...state.talon, ...state.discards]) +
		sumPoints(state.trick.map((p) => p.card)) +
		SEATS.reduce(
			(n, s) => n + sumPoints(state.tricks[s].flatMap((t) => t.cards.map((p) => p.card))),
			0
		);
	expect(inPlay).toBe(sumPoints(ALL_CARDS));
}

interface Stats {
	contracts: Partial<Record<ContractId, number>>;
	reasons: Partial<Record<ResultReason, number>>;
	withoutTalon: number;
	doubled: number;
	redoubled: number;
	announcements: number;
}

/** Throws with context when a per-action invariant breaks (cheaper than `expect` in hot loops). */
function check(ok: boolean, seed: number, what: string): void {
	if (!ok) throw new Error(`Seed ${seed}: ${what}`);
}

const same = (a: Action, b: Action) => JSON.stringify(a) === JSON.stringify(b);

function playGame(seed: number, stats: Stats): GameState {
	const rng = mulberry32(seed);
	let state = newGame({ seed, dealer: SEATS[seed % 3] });
	const events: GameEvent[] = [...openingEvents(state)];
	for (let guard = 0; state.result === null; guard++) {
		check(guard < 150, seed, 'game does not end');
		const seat = state.turn as Seat;
		const view = viewFor(state, seat);
		const action = chooseAction(state, seat, rng);
		check(
			view.legalActions.some((a) => same(a, action)),
			seed,
			'view lacks the action'
		);
		check(isLegalAction(state, seat, action), seed, `illegal ${JSON.stringify(action)}`);
		for (const other of SEATS) {
			check(other === seat || legalActions(state, other).length === 0, seed, 'two seats on turn');
		}
		const outcome = applyAction(state, seat, action);
		events.push(...outcome.events);
		state = outcome.state;
		const all = cardsInGame(state);
		check(all.length === 20 && new Set(all.map(cardKey)).size === 20, seed, 'cards lost');
		if (state.phase === 'play' && state.result === null) {
			for (const s of SEATS) {
				const held = state.hands[s].length + (state.trick.some((p) => p.seat === s) ? 1 : 0);
				check(held === 6 - state.trickCount, seed, `${s} holds ${held} cards`);
			}
		}
	}
	const result = state.result as GameResult;
	expect(state.phase).toBe('done');
	expect(state.turn).toBeNull();
	expect(events.at(-1)).toEqual({ type: 'gameOver', result });
	expect(events.filter((e) => e.type === 'gameOver')).toHaveLength(1);
	checkResult(state, result);
	stats.contracts[result.contract] = (stats.contracts[result.contract] ?? 0) + 1;
	stats.reasons[result.reason] = (stats.reasons[result.reason] ?? 0) + 1;
	if (result.withoutTalon) stats.withoutTalon++;
	if (result.multiplier >= 2) stats.doubled++;
	if (result.multiplier === 4) stats.redoubled++;
	stats.announcements += events.filter((e) => e.type === 'announced').length;
	return state;
}

describe('random games', () => {
	it(
		'play 800 seeded games to the end with legal actions and rule-conform results',
		{ timeout: 30_000 },
		() => {
			const stats: Stats = {
				contracts: {},
				reasons: {},
				withoutTalon: 0,
				doubled: 0,
				redoubled: 0,
				announcements: 0
			};
			for (let i = 0; i < 800; i++) playGame(deriveSeed(77, i), stats);
			for (const id of Object.keys(CONTRACTS) as ContractId[]) {
				expect(stats.contracts[id] ?? 0).toBeGreaterThan(0);
			}
			for (const reason of [
				'reached66',
				'lastTrick',
				'defenderTrick',
				'declarerTrick',
				'noTricks',
				'allTricks',
				'ringerlMissing'
			] as ResultReason[]) {
				expect(stats.reasons[reason] ?? 0).toBeGreaterThan(0);
			}
			expect(stats.withoutTalon).toBeGreaterThan(0);
			expect(stats.doubled).toBeGreaterThan(0);
			expect(stats.redoubled).toBeGreaterThan(0);
			expect(stats.announcements).toBeGreaterThan(0);
		}
	);

	it('is deterministic per seed', () => {
		const stats: Stats = {
			contracts: {},
			reasons: {},
			withoutTalon: 0,
			doubled: 0,
			redoubled: 0,
			announcements: 0
		};
		expect(playGame(123, stats)).toEqual(playGame(123, stats));
	});
});

describe('random Partien', () => {
	it('count down from 24 and end with the right winners', { timeout: 30_000 }, () => {
		for (let m = 0; m < 30; m++) {
			let match: MatchState = newMatch(
				{ mode: m % 5 === 0 ? 'single' : 'bummerl', level: 'mittel', deck: 'doppeldeutsch' },
				deriveSeed(5, m)
			);
			const rng = mulberry32(m);
			for (let guard = 0; !isMatchOver(match); guard++) {
				expect(guard).toBeLessThan(5000);
				if (match.current.result !== null) {
					match = nextGame(match);
					continue;
				}
				const seat = match.current.turn as Seat;
				match = applyMatchAction(match, seat, chooseAction(match.current, seat, rng)).match;
			}
			expect(match.remaining).toEqual(remainingAfter(match.games));
			const winners = match.winners as Seat[];
			if (match.mode === 'single') {
				expect(match.games).toHaveLength(1);
				expect(winners).toEqual(match.games[0].winners);
			} else {
				expect(winners).toEqual(SEATS.filter((s) => match.remaining[s] === 0));
				expect(winners.length).toBeGreaterThan(0);
				for (const seat of SEATS) {
					expect([0, 1, 2, 4]).toContain(match.bummal[seat]);
					expect(match.bummal[seat] === 0).toBe(winners.includes(seat));
				}
				// Only the final game brought anyone to 0.
				const before = remainingAfter(match.games.slice(0, -1));
				expect(SEATS.every((s) => before[s] > 0)).toBe(true);
			}
		}
	});
});

it('cardPoints add up to 120', () => {
	expect(ALL_CARDS.reduce((n, c) => n + cardPoints(c), 0)).toBe(120);
});
