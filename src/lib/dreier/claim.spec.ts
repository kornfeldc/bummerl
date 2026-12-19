import { describe, expect, it } from 'vitest';
import { ALL_CARDS, type Card } from '$lib/schnapsen/cards';
import { mulberry32, randomInt, shuffle, type Rng } from '$lib/schnapsen/random';
import { DoubleDummySolver, solverRules } from './ai/solver';
import { idsOf, maskOf, popcount, seatIndex, suitIndex } from './ai/model';
import {
	canClaim,
	canClaimView,
	claimPosition,
	claimPositionFromView,
	mayClaim,
	searchClaim,
	type ClaimPosition
} from './claim';
import { applyAction, IllegalActionError, legalActions, type GameState } from './game';
import { CONTRACTS, rolesFor, SEATS, type ContractId, type Seat } from './rules';
import { card, playPosition, randomPlayout, type PlaySpec } from './test-utils';
import { viewFor } from './view';

const position = (spec: Omit<PlaySpec, 'dealer' | 'declarer'> & Partial<PlaySpec>) =>
	playPosition({ dealer: 'resi', declarer: 'player', trump: 'herz', ...spec });

describe('canClaim', () => {
	it('lays down a Gang with Ass and Zehner in three suits', () => {
		const state = position({
			contract: 'gang',
			hands: {
				player: 'hA h10 sA s10 gA g10',
				franz: 'hK hO hU sK sO sU',
				resi: 'gK gO gU eA e10 eK'
			},
			dead: 'eO eU'
		});
		expect(state.turn).toBe('player');
		expect(canClaim(state)).toBe(true);
	});

	it('does not lay down a Gang with a König that a Zehner can beat', () => {
		const state = position({
			contract: 'gang',
			hands: {
				player: 'hA h10 sA s10 gA gK',
				franz: 'hK hO hU sK sO sU',
				resi: 'g10 gO gU eA e10 eK'
			},
			dead: 'eO eU'
		});
		expect(canClaim(state)).toBe(false);
	});

	it('lays down a Bettler with the lowest cards of every suit, with and without the talon', () => {
		const hands = {
			player: 'hU sU gU eU hO sO',
			franz: 'hA h10 sA s10 gO eO',
			resi: 'hK sK gA g10 gK eK'
		};
		expect(canClaim(position({ contract: 'bettler', hands, dead: 'eA e10' }))).toBe(true);
		expect(
			canClaim(position({ contract: 'bettler', hands, dead: 'eA e10', withoutTalon: true }))
		).toBe(true);
	});

	it('does not lay down when the declarer would have to guess', () => {
		// Hearts and spades each have only Ass and Zehner left. Ohne Talon, one pair may lie in the
		// talon, so the lead could win a trick; he cannot know which suit is safe.
		const spec = {
			contract: 'bettler' as const,
			hands: {
				player: 'hU hO hK sU sO sK',
				franz: 'hA h10 gA g10 gK gO',
				resi: 'sA s10 gU eA e10 eK'
			},
			dead: 'eO eU'
		};
		expect(canClaim(position({ ...spec, withoutTalon: true }))).toBe(false);
		// With the talon taken, every unseen card is in a defender's hand: certain.
		expect(canClaim(position(spec))).toBe(true);
	});

	it('uses what the tricks showed: both defenders without herz leave the Zehner in the talon', () => {
		// Gang ohne Talon. Before the first trick the herz Zehner may lie in a defender's hand.
		const deal = { contract: 'gang' as const, withoutTalon: true, dead: 'h10 hU' };
		const before = position({
			...deal,
			hands: {
				player: 'hA hK hO sA s10 gA',
				franz: 'sK sO g10 eA e10 eU',
				resi: 'sU gK gO eK eO gU'
			}
		});
		expect(canClaim(before)).toBe(false);
		// Both discarded on the herz Ober: the Zehner can only be in the talon.
		const after = position({
			...deal,
			hands: { player: 'hA hK sA s10 gA', franz: 'sK sO g10 eA e10', resi: 'sU gK gO eK eO' },
			tricks: [{ leader: 'player', cards: 'hO eU gU' }]
		});
		expect(canClaim(after)).toBe(true);
	});

	it('never lays down a Normalspiel, and only on the declarer’s turn', () => {
		const normal = position({
			contract: 'normal',
			hands: {
				player: 'hA h10 hK hO hU sA',
				franz: 's10 sK sO sU gA g10',
				resi: 'gK gO gU eA e10 eK'
			},
			dead: 'eO eU',
			leader: 'player'
		});
		expect(canClaim(normal)).toBe(false);
		const gang = position({
			contract: 'gang',
			hands: { player: 'h10 sA s10 gA', franz: 'hK hO hU sK sO', resi: 'gK gO gU eA e10' },
			dead: 'eO eU',
			tricks: [{ leader: 'player', cards: 'g10 sU eK' }],
			trick: 'hA'
		});
		expect(gang.turn).toBe('franz');
		expect(canClaim(gang)).toBe(false);
		expect(mayClaim(viewFor(gang, 'franz'))).toBe(false);
	});

	it('lets the declarer claim in the middle of a trick a defender led', () => {
		// Kontrabauernschnapser: Vorhand (Franz) leads against Resi.
		const state = playPosition({
			dealer: 'player',
			declarer: 'resi',
			contract: 'kontrabauernschnapser',
			trump: 'herz',
			hands: {
				player: 'sK sO sU gK gO gU',
				franz: 'eA e10 eK eO s10 g10',
				resi: 'hA h10 hK hO hU sA'
			},
			dead: 'gA eU'
		});
		expect(state.turn).toBe('franz');
		expect(canClaim(state)).toBe(false);
		const led = applyAction(state, 'franz', { type: 'play', card: card('eA') }).state;
		const followed = applyAction(led, 'resi', { type: 'play', card: card('hU') }).state;
		// Resi trumped the Ass and holds every trump left: certain once she is on turn again.
		expect(canClaim(led)).toBe(true);
		expect(followed.turn).toBe('player');
		expect(canClaim(followed)).toBe(false);
	});
});

describe('the claim action', () => {
	const gang = () =>
		position({
			contract: 'gang',
			withoutTalon: true,
			multiplier: 2,
			hands: {
				player: 'hA h10 sA s10 gA g10',
				franz: 'hK hO hU sK sO sU',
				resi: 'gK gO gU eA e10 eK'
			},
			dead: 'eO eU'
		});

	it('ends the game with the declarer winning and shows his hand', () => {
		const state = gang();
		expect(legalActions(state, 'player').some((action) => action.type === 'claim')).toBe(false);
		const { state: next, events } = applyAction(state, 'player', { type: 'claim' });
		expect(events[0]).toEqual({ type: 'claimed', seat: 'player', hand: state.hands.player });
		expect(next.phase).toBe('done');
		expect(next.result).toMatchObject({
			won: true,
			reason: 'claimed',
			baseValue: 9,
			talonBonus: 1,
			value: 20,
			winners: ['player'],
			instantHand: state.hands.player
		});
		expect(next.result?.written).toEqual({ player: 20, franz: 0, resi: 0 });
	});

	it('is refused when the contract is not certain or the seat is not the declarer', () => {
		const unsure = position({
			contract: 'gang',
			hands: {
				player: 'hA h10 sA s10 gA gK',
				franz: 'hK hO hU sK sO sU',
				resi: 'g10 gO gU eA e10 eK'
			},
			dead: 'eO eU'
		});
		expect(() => applyAction(unsure, 'player', { type: 'claim' })).toThrow(IllegalActionError);
		expect(() => applyAction(gang(), 'franz', { type: 'claim' })).toThrow(IllegalActionError);
	});
});

/** A random layout of the unseen cards that fits `position`, or null. */
function sampleLayout(position: ClaimPosition, rng: Rng): [number, number, number] | null {
	const defenders = [0, 1, 2].filter((seat) => seat !== position.declarer);
	const requiredBy = (bit: number) =>
		defenders.find((seat) => (position.required[seat] & bit) !== 0);
	for (let attempt = 0; attempt < 200; attempt++) {
		const hands: [number, number, number] = [0, 0, 0];
		hands[position.declarer] = position.declarerHand;
		let talon = 0;
		let ok = true;
		for (const id of shuffle(idsOf(position.unseen), rng)) {
			const bit = 1 << id;
			const owner = requiredBy(bit);
			const options = defenders.filter(
				(seat) =>
					(owner === undefined || owner === seat) &&
					(position.excluded[seat] & bit) === 0 &&
					popcount(hands[seat]) < position.handSizes[seat]
			);
			if (owner === undefined && talon < position.hidden) options.push(-1);
			if (options.length === 0) {
				ok = false;
				break;
			}
			const pick = options[randomInt(rng, options.length)];
			if (pick >= 0) hands[pick] |= bit;
			else talon++;
		}
		if (ok) return hands;
	}
	return null;
}

function solvedWin(state: GameState, pos: ClaimPosition, hands: [number, number, number]): number {
	const contract = CONTRACTS[state.contract as ContractId];
	const solver = new DoubleDummySolver(
		solverRules(contract.id, suitIndex(state.trump), pos.declarer, 'win')
	);
	solver.setPosition({
		hands,
		leader: pos.leader,
		trick: pos.trick,
		tricksDone: pos.tricksDone,
		declarerPoints: pos.declarerPoints,
		defenderPoints: 0,
		declarerTricks: pos.declarerTricks,
		defenderTricks: pos.tricksDone - pos.declarerTricks,
		declarerAnnounced: pos.declarerAnnounced,
		defenderAnnounced: 0,
		declarer20: pos.declarer20,
		declarer40: pos.declarer40
	});
	return solver.value();
}

const CLAIMABLE: ContractId[] = (Object.keys(CONTRACTS) as ContractId[]).filter(
	(id) => CONTRACTS[id].goal !== 'sixtySix'
);
const STRENGTH: Record<Card['rank'], number> = { A: 5, '10': 4, K: 3, O: 2, U: 1 };
const code = (c: Card) => ({ herz: 'h', schelle: 's', gruen: 'g', eichel: 'e' })[c.suit] + c.rank;

/** Positions in the play phase with strong declarer hands (weak ones for the Bettler). */
function* positions(count: number, seed: number): Generator<GameState> {
	const rng = mulberry32(seed);
	for (let n = 0; n < count; n++) {
		const contract = CLAIMABLE[n % CLAIMABLE.length];
		const spec = CONTRACTS[contract];
		const dealer = SEATS[n % 3];
		const roles = rolesFor(dealer);
		const declarer: Seat =
			spec.bidders === 'vorhand'
				? roles.vorhand
				: spec.bidders === 'others'
					? roles.mittelhand
					: SEATS[randomInt(rng, 3)];
		const sign = spec.goal === 'noTricks' ? -1 : 1;
		const sorted = ALL_CARDS.map((c) => ({ c, k: sign * STRENGTH[c.rank] + rng() * 3 })).sort(
			(a, b) => b.k - a.k
		);
		const rest = shuffle(
			sorted.slice(6).map((x) => x.c),
			rng
		);
		const [first, second] = SEATS.filter((seat) => seat !== declarer);
		const hands = {
			[declarer]: sorted
				.slice(0, 6)
				.map((x) => code(x.c))
				.join(' '),
			[first]: rest.slice(0, 6).map(code).join(' '),
			[second]: rest.slice(6, 12).map(code).join(' ')
		} as Record<Seat, string>;
		let state = playPosition({
			dealer,
			declarer,
			contract,
			hands,
			trump: 'herz',
			withoutTalon: n % 3 === 0,
			dead: rest.slice(12).map(code).join(' ')
		});
		state = randomPlayout(state, n, randomInt(rng, 7));
		// Up to the declarer's turn, so a claim is possible.
		for (let guard = 0; guard < 3 && state.result === null && state.turn !== declarer; guard++) {
			state = randomPlayout(state, n + guard, 1);
		}
		if (state.result === null && state.turn === declarer) yield state;
	}
}

describe('claims are sound', () => {
	it('views and states give the same position, and every claim wins in every layout', () => {
		const rng = mulberry32(5);
		let claims = 0;
		let checked = 0;
		for (const state of positions(500, 11)) {
			const pos = claimPosition(state);
			const view = viewFor(state, state.declarer as Seat);
			expect(claimPositionFromView(view)).toEqual(pos);
			const certain = canClaim(state);
			expect(canClaimView(view)).toBe(certain);
			expect(searchClaim(pos).limited).toBe(false);
			if (!certain) continue;
			claims++;
			const actual: [number, number, number] = [0, 0, 0];
			for (const seat of SEATS) actual[seatIndex(seat)] = maskOf(state.hands[seat]);
			expect(solvedWin(state, pos, actual)).toBe(1);
			for (let i = 0; i < 6; i++) {
				const layout = sampleLayout(pos, rng);
				if (!layout) continue;
				checked++;
				expect(solvedWin(state, pos, layout)).toBe(1);
			}
		}
		expect(claims).toBeGreaterThan(100);
		expect(checked).toBeGreaterThan(claims * 4);
	});
});
