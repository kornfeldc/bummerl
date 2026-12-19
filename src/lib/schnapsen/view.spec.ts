import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardKey, sameCard, type Card } from './cards';
import { applyAction, legalActions, newGame, type GameState } from './game';
import { mulberry32, randomInt, shuffle } from './random';
import type { Seat } from './rules';
import { card, position } from './test-utils';
import { eventsFor, viewFor } from './view';

/** Plays `moves` random legal actions from a fresh deal. */
function randomState(seed: number, moves: number): GameState {
	const rng = mulberry32(seed);
	let state = newGame({ seed, dealer: seed % 2 ? 'player' : 'computer' });
	for (let i = 0; i < moves && !state.result; i++) {
		const seat = state.turn as Seat;
		const actions = legalActions(state, seat);
		state = applyAction(state, seat, actions[randomInt(rng, actions.length)]).state;
	}
	return state;
}

/** Same public situation, different hidden cards: swaps the opponent's hand with the talon and reshuffles it. */
function rearrangeHidden(state: GameState, opponent: Seat, seed: number): GameState {
	const hidden = shuffle([...state.hands[opponent], ...state.talon], mulberry32(seed));
	return {
		...state,
		hands: { ...state.hands, [opponent]: hidden.slice(0, state.hands[opponent].length) },
		talon: hidden.slice(state.hands[opponent].length)
	};
}

describe('viewFor', () => {
	it('never depends on the opponent’s hand or the talon order', () => {
		let compared = 0;
		for (let seed = 1; seed <= 150; seed++) {
			const state = randomState(seed, seed % 17);
			if (state.result) continue;
			for (const seat of ['player', 'computer'] as Seat[]) {
				const opponent: Seat = seat === 'player' ? 'computer' : 'player';
				const other = rearrangeHidden(state, opponent, seed * 31);
				expect(viewFor(other, seat)).toEqual(viewFor(state, seat));
				compared++;
			}
		}
		expect(compared).toBeGreaterThan(150);
	});

	it('shows own hand and tricks, but only the count and first trick of the opponent', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eK',
			leader: 'player',
			hands: { player: 'gK gO sU sO eU', computer: 'hU eO gU sK hO' },
			playerTricks: 'hA h10 sA s10 gA g10',
			announcements: { computer: [{ suit: 'schelle', points: 20 }] }
		});
		const view = viewFor(state, 'player');
		expect(view.hand).toEqual(state.hands.player);
		expect(view.tricks).toEqual(state.tricks.player);
		expect(view.opponentTrickCount).toBe(1);
		expect(view.opponentFirstTrick).toEqual(state.tricks.computer[0]);
		expect(view.opponentHandCount).toBe(5);
		expect(view.opponentAnnouncements).toEqual([{ suit: 'schelle', points: 20, counted: true }]);
		expect(view.score).toEqual({ tricks: 3, trickPoints: 63, announced: 0, pending: 0, total: 63 });
		expect(view.talonCount).toBe(1);
		expect(view.trumpCard).toEqual(card('hK'));
		expect(Object.keys(view)).not.toContain('hands');
		expect(Object.keys(view)).not.toContain('talon');
		expect(JSON.stringify(view)).not.toContain('"seed"');
	});

	it('lets the computer look at the player’s first trick, just like the player', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eK',
			leader: 'player',
			hands: { player: 'gK gO sU sO eU', computer: 'hU eO gU sK hO' },
			playerTricks: 'hA h10 sA s10 gA g10'
		});
		const view = viewFor(state, 'computer');
		expect(view.opponentTrickCount).toBe(3);
		expect(view.opponentFirstTrick).toEqual(state.tricks.player[0]);
		// It saw every card played on the table, so none of them counts as unseen.
		const played = state.tricks.player.flatMap((trick) => [trick.lead, trick.follow]);
		expect(view.unseen.some((unseen) => played.some((p) => sameCard(p, unseen)))).toBe(false);
	});

	it('lists unseen cards: the opponent’s hand plus the face-down talon', () => {
		const state = randomState(4, 6);
		const unseen = viewFor(state, 'player').unseen.map(cardKey).sort();
		expect(unseen).toEqual([...state.hands.computer, ...state.talon].map(cardKey).sort());
	});

	it('unseen cards are exactly the opponent’s hand once the talon is used up', () => {
		const state = position({
			trump: 'herz',
			leader: 'player',
			hands: { player: 'sA gK', computer: 'sU eU' },
			playerTricks: 'hA h10 gA g10 eK eO'
		});
		expect(viewFor(state, 'player').unseen).toEqual(
			ALL_CARDS.filter((c) => state.hands.computer.some((h: Card) => sameCard(h, c)))
		);
	});
});

describe('eventsFor', () => {
	it('hides the opponent’s face-down draw but not the trump card', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'sU',
			leader: 'player',
			hands: { player: 'hA h10 sA s10 sK', computer: 'gA g10 gK gO eA' },
			playerTricks: 'hO hU sO gU'
		});
		const led = applyAction(state, 'player', { type: 'play', card: card('sA') }).state;
		const { events } = applyAction(led, 'computer', { type: 'play', card: card('gO') });
		const forComputer = eventsFor(events, 'computer');
		expect(forComputer.at(-1)).toEqual({
			type: 'cardsDrawn',
			draws: [
				{ seat: 'player', card: null, trumpCard: false },
				{ seat: 'computer', card: card('hK'), trumpCard: true }
			]
		});
		expect(eventsFor(events, 'player')).toEqual(events);
	});
});
