import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardKey, type Card } from '$lib/schnapsen/cards';
import { deriveSeed, mulberry32, randomInt, shuffle, type Rng } from '$lib/schnapsen/random';
import {
	applyAction,
	legalActions,
	type GameResult,
	type GameState,
	type PlayAction
} from '../game';
import { CONTRACT_IDS, CONTRACTS, rolesFor, SEATS, type ContractId, type Seat } from '../rules';
import { playPosition } from '../test-utils';
import { viewFor } from '../view';
import { publicPosition } from './history';
import { cardId, maskOf, seatIndex, suitIndex } from './model';
import { DoubleDummySolver, solverRules, type Objective } from './solver';

const CODES: Record<Card['suit'], string> = { herz: 'h', schelle: 's', gruen: 'g', eichel: 'e' };
const code = (cards: readonly Card[]) => cards.map((c) => CODES[c.suit] + c.rank).join(' ');

/** A random play position for `contract`: random hands, then `tricks` random tricks. */
function randomPosition(contract: ContractId, rng: Rng, tricks: number): GameState | null {
	const deck = shuffle(ALL_CARDS, rng);
	const dealer = SEATS[randomInt(rng, 3)];
	const roles = rolesFor(dealer);
	const bidders = CONTRACTS[contract].bidders;
	const declarer: Seat =
		bidders === 'vorhand' || bidders === 'nobody'
			? roles.vorhand
			: bidders === 'others'
				? [roles.mittelhand, roles.hinterhand][randomInt(rng, 2)]
				: SEATS[randomInt(rng, 3)];
	let state = playPosition({
		dealer,
		declarer,
		contract,
		trump: (['herz', 'schelle', 'gruen', 'eichel'] as const)[randomInt(rng, 4)],
		withoutTalon: rng() < 0.3,
		hands: {
			player: code(deck.slice(0, 6)),
			franz: code(deck.slice(6, 12)),
			resi: code(deck.slice(12, 18))
		},
		dead: code(deck.slice(18))
	});
	for (let played = 0; state.result === null && played < tricks * 3; played++) {
		const seat = state.turn as Seat;
		const actions = legalActions(state, seat);
		state = applyAction(state, seat, actions[randomInt(rng, actions.length)]).state;
	}
	return state.result === null ? state : null;
}

function resultValue(result: GameResult, objective: Objective): number {
	const sign = result.won ? 1 : -1;
	if (objective === 'win' || CONTRACTS[result.contract].goal !== 'sixtySix') return sign;
	return sign * result.baseValue;
}

/** Minimax over the real engine (every legal action, with and without announcing). */
function bruteForce(state: GameState, objective: Objective, alpha = -9, beta = 9): number {
	if (state.result) return resultValue(state.result, objective);
	const seat = state.turn as Seat;
	const maximising = seat === state.declarer;
	let best = maximising ? -9 : 9;
	for (const action of legalActions(state, seat)) {
		const value = bruteForce(applyAction(state, seat, action).state, objective, alpha, beta);
		if (maximising) {
			best = Math.max(best, value);
			alpha = Math.max(alpha, best);
		} else {
			best = Math.min(best, value);
			beta = Math.min(beta, best);
		}
		if (alpha >= beta) break;
	}
	return best;
}

/** The play action for `card` as the solver plays it: announcing whenever the card may. */
function solverAction(state: GameState, card: Card): PlayAction | undefined {
	const plays = legalActions(state, state.turn as Seat).filter(
		(a): a is PlayAction => a.type === 'play' && cardKey(a.card) === cardKey(card)
	);
	return plays.find((a) => a.announce) ?? plays[0];
}

function solverFor(state: GameState, objective: Objective): DoubleDummySolver {
	const solver = new DoubleDummySolver(
		solverRules(
			state.contract as ContractId,
			suitIndex(state.trump),
			seatIndex(state.declarer as Seat),
			objective
		)
	);
	const base = publicPosition(viewFor(state, state.turn as Seat));
	solver.setPosition({
		...base,
		hands: [maskOf(state.hands.player), maskOf(state.hands.franz), maskOf(state.hands.resi)]
	});
	return solver;
}

describe('double-dummy solver', () => {
	it('agrees with a brute force over the engine on random endgames of every contract', () => {
		let checked = 0;
		for (const contract of CONTRACT_IDS) {
			let found = 0;
			for (let i = 0; found < 16 && i < 400; i++) {
				const rng = mulberry32(deriveSeed(CONTRACT_IDS.indexOf(contract) + 1, i));
				// 9 to 12 cards left (up to 15 in the contracts that end at a single trick).
				const quick = CONTRACTS[contract].goal !== 'sixtySix';
				const state = randomPosition(contract, rng, (quick ? 1 : 2) + (i % 2));
				if (!state) continue;
				found++;
				for (const objective of ['win', 'points'] as const) {
					const solver = solverFor(state, objective);
					expect(solver.value(), `${contract} ${objective}`).toBe(bruteForce(state, objective));
					// Each legal card's value matches the engine after that card.
					for (const card of state.hands[state.turn as Seat]) {
						const action = solverAction(state, card);
						if (!action) continue;
						const after = applyAction(state, state.turn as Seat, action).state;
						expect(solver.valueAfter(cardId(card))).toBe(bruteForce(after, objective));
					}
				}
				checked++;
			}
		}
		expect(checked).toBe(16 * CONTRACT_IDS.length);
	});

	it('predicts the engine result of full games played by the solver for all seats', () => {
		let games = 0;
		for (let i = 0; i < 60; i++) {
			const rng = mulberry32(deriveSeed(4711, i));
			const contract = CONTRACT_IDS[i % CONTRACT_IDS.length];
			let state = randomPosition(contract, rng, 0);
			if (!state) continue;
			const objective: Objective = i % 2 === 0 ? 'points' : 'win';
			const predicted = solverFor(state, objective).value();
			while (state.result === null) {
				const seat = state.turn as Seat;
				const solver = solverFor(state, objective);
				const value = solver.value();
				const current: GameState = state;
				const best: PlayAction | undefined = current.hands[seat]
					.map((card) => solverAction(current, card))
					.find((a) => a !== undefined && solver.valueAfter(cardId(a.card)) === value);
				expect(best).toBeDefined();
				state = applyAction(state, seat, best!).state;
			}
			expect(resultValue(state.result, objective)).toBe(predicted);
			games++;
		}
		expect(games).toBe(60);
	});
});
