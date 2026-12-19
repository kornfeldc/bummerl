/**
 * leicht: simple rules, no sampling.
 * - Trump: asks for a new deal with three Unter, else names its longest suit (more Augen break
 *   ties) and turns up when it has no two cards of one suit.
 * - Bidding: only an obviously strong hand bids, with the talon: Bauernschnapser (Vorhand; at least
 *   three trumps, no card that can be beaten), Gang (no card that can be beaten) or Bettler (no
 *   Ass, no Zehner, at most one König). Otherwise "Weiter".
 * - Talon: always takes it; never raises; never says Kontra or Re.
 * - Discard: its lowest non-trump cards, keeping pairs; in a Bettler its highest cards (keeping an
 *   Ass in an Ass-Bettler, as the rules demand); never a card of a Farbenringerl's full suit.
 * - Play: a random legal card, but always announces a 20/40 it holds when leading (the 40 first).
 */
import { cardPoints, SUITS } from '$lib/schnapsen/cards';
import { randomInt, type Rng } from '$lib/schnapsen/random';
import type { Action, DiscardAction, PlayAction } from '../game';
import { CONTRACTS, type ContractId } from '../rules';
import type { SeatView } from '../view';
import { losers, suitScores } from './evaluate';
import { actionsOf, assertTurn, canDo, playCandidates } from './helpers';
import {
	ACE_MASK,
	cardId,
	FULL_MASK,
	fullSuitIndex,
	maskOf,
	pairMask,
	popcount,
	rankOf,
	SUIT_MASKS,
	suitIndex,
	suitOf
} from './model';

function chooseTrump(view: SeatView): Action {
	if (canDo(view, 'redeal')) return { type: 'redeal' };
	const scores = suitScores(maskOf(view.hand));
	let best = 0;
	for (let suit = 1; suit < 4; suit++) if (scores[suit] > scores[best]) best = suit;
	if (scores[best] < 200) return { type: 'turnUp' };
	return { type: 'chooseTrump', suit: SUITS[best] };
}

/** The obviously strong contracts of a hand, highest value first. */
export function obviousContracts(view: SeatView): ContractId[] {
	const hand = maskOf(view.hand);
	const outside = FULL_MASK & ~hand;
	const trump = suitIndex(view.trump);
	const clean = losers(hand, 'standard', outside) === 0;
	const found: ContractId[] = [];
	if (view.role === 'vorhand' && trump >= 0 && clean && popcount(hand & SUIT_MASKS[trump]) >= 3) {
		found.push('bauernschnapser');
	}
	if (clean) found.push('gang');
	const kings = view.hand.filter((card) => card.rank === 'K').length;
	if ((hand & ACE_MASK) === 0 && !view.hand.some((card) => card.rank === '10') && kings <= 1) {
		found.push('bettler');
	}
	return found;
}

function chooseBid(view: SeatView): Action {
	const bids = actionsOf(view, 'bid');
	for (const contract of obviousContracts(view)) {
		const bid = bids.find((b) => b.contract === contract && !b.withoutTalon);
		if (bid) return bid;
	}
	return { type: 'pass' };
}

/** Discard: lowest non-trump cards keeping pairs; highest cards in a Bettler. */
export function leichtDiscard(view: SeatView): DiscardAction {
	const legal = actionsOf(view, 'discard');
	const contract = CONTRACTS[view.contract as ContractId];
	const hand = maskOf(view.hand);
	const trump = contract.trump ? suitIndex(view.trump) : -1;
	// Farbenringerl / Herrenschnapser: the full suit must stay, or the game is lost at once.
	const fullSuit = fullSuitIndex(hand, contract.needsFullSuit, suitIndex(view.trump));
	const cost = (id: number): number => {
		if (suitOf(id) === fullSuit) return 1000;
		const card = view.hand.find((c) => cardId(c) === id) ?? null;
		const points = card ? cardPoints(card) : 0;
		if (contract.goal === 'noTricks') return -points;
		const pair = pairMask(suitOf(id));
		const inPair = (rankOf(id) === 2 || rankOf(id) === 3) && (hand & pair) === pair;
		return points + (suitOf(id) === trump ? 100 : 0) + (inPair ? 50 : 0);
	};
	let best = legal[0];
	let bestCost = Infinity;
	for (const action of legal) {
		const c = cost(cardId(action.cards[0])) + cost(cardId(action.cards[1]));
		if (c < bestCost) {
			best = action;
			bestCost = c;
		}
	}
	return best;
}

function choosePlay(view: SeatView, rng: Rng): Action {
	const announcing = actionsOf(view, 'play').filter((a) => a.announce);
	if (announcing.length > 0) {
		const forty = announcing.filter((a) => a.card.suit === view.trump);
		const pool = forty.length > 0 ? forty : announcing;
		return pool.find((a) => a.card.rank === 'O') ?? pool[0];
	}
	const cards: PlayAction[] = playCandidates(view);
	return cards[randomInt(rng, cards.length)];
}

export function chooseAction(view: SeatView, rng: Rng): Action {
	assertTurn(view);
	switch (view.phase) {
		case 'trump':
			return chooseTrump(view);
		case 'bidding':
			return chooseBid(view);
		case 'talon':
			return { type: 'takeTalon' };
		case 'discard':
			return leichtDiscard(view);
		case 'raise':
			return { type: 'keep' };
		case 'kontra':
			return { type: 'noDouble' };
		case 'play':
			return choosePlay(view, rng);
		default:
			return view.legalActions[0];
	}
}
