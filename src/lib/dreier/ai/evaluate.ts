/**
 * Hand heuristics shared by the computer players: a rough chance that a hand makes a contract
 * ("fit"), discard ranking per contract and the trump choice. They are cheap rules of thumb: leicht
 * decides with them, mittel and schwer use them to shortlist candidates and to weigh sampled
 * layouts by the bids they have seen, then judge the shortlist by sampling and exact search.
 */
import { CONTRACTS, type CardOrder, type ContractId, type FullSuit } from '../rules';
import {
	ACE_MASK,
	FULL_MASK,
	fullSuitIndex,
	HIGHER,
	idsOf,
	isInstantWinMask,
	KING,
	OBER,
	pairMask,
	POINTS,
	popcount,
	rankOf,
	STRENGTH,
	SUIT_MASKS,
	suitOf
} from './model';

/** Cards of `hand` that some card in `outside` can beat within its suit. */
export function losers(hand: number, order: CardOrder, outside: number): number {
	let count = 0;
	for (let m = hand; m !== 0; m &= m - 1) {
		const id = 31 - Math.clz32(m & -m);
		if ((HIGHER[order][id] & outside) !== 0) count++;
	}
	return count;
}

const ALL_TRICKS_NO_TRUMP = [0.95, 0.3, 0.06, 0.02, 0.01];
const ALL_TRICKS_TRUMP = [0.92, 0.25, 0.04, 0.01, 0.01];
const BETTLER_DANGER = [0.85, 0.45, 0.2, 0.06, 0.02];

const at = (table: readonly number[], index: number) => table[Math.min(index, table.length - 1)];

/** Danger of each card in a no-trick contract, by the number of stronger cards outside. */
function bettlerFit(hand: number, outside: number, assBettler: boolean): number {
	let fit = 1;
	let aceSoftened = !assBettler;
	let shortSuit = false;
	for (let suit = 0; suit < 4; suit++) {
		if (popcount(hand & SUIT_MASKS[suit]) <= 1) shortSuit = true;
	}
	for (const id of idsOf(hand)) {
		let danger = at(BETTLER_DANGER, popcount(HIGHER.standard[id] & outside));
		if (!aceSoftened && rankOf(id) === 0) {
			// The Ass that must stay can be thrown on a suit the declarer is void in.
			danger = shortSuit ? 0.35 : 0.6;
			aceSoftened = true;
		}
		fit *= 1 - danger;
	}
	return fit;
}

function trumpAllTricksFit(hand: number, trump: number, outside: number): number {
	if (trump < 0) return 0;
	const trumps = popcount(hand & SUIT_MASKS[trump]);
	const missing = losers(hand, 'standard', outside);
	if (trumps >= 3) return at(ALL_TRICKS_TRUMP, missing);
	if (trumps === 2) return at(ALL_TRICKS_TRUMP, missing) * 0.45;
	return 0.01;
}

/** Quick tricks for a Schnapser: top trumps in sequence plus side Asses (and their Zehner). */
function schnapserFit(hand: number, trump: number, outside: number): number {
	if (trump < 0) return 0;
	let winners = 0;
	let points = 0;
	for (const id of idsOf(hand)) {
		if ((HIGHER.standard[id] & outside) === 0 && (suitOf(id) === trump || rankOf(id) <= 1)) {
			winners++;
			points += POINTS[id];
		}
	}
	const has40 = (hand & pairMask(trump)) === pairMask(trump);
	let has20 = false;
	for (let suit = 0; suit < 4; suit++) {
		if (suit !== trump && (hand & pairMask(suit)) === pairMask(suit)) has20 = true;
	}
	if (has40 && winners >= 2) return 0.75;
	if (has20 && winners >= 3) return 0.65;
	if (winners >= 4 || (winners >= 3 && points + (has20 ? 20 : 0) >= 40)) return 0.55;
	if (winners >= 3) return 0.25;
	if (has40 && winners >= 1) return 0.2;
	return 0.03;
}

/**
 * Rough chance that `hand` (6 cards, after any talon step) makes `contract` as declarer. `outside`
 * are the cards that may lie with the opponents (default: every card not in the hand).
 */
export function contractFit(
	hand: number,
	contract: ContractId,
	namedTrump: number,
	outside = FULL_MASK & ~hand
): number {
	const spec = CONTRACTS[contract];
	const trump = spec.trump ? namedTrump : -1;
	if (spec.needsFullSuit !== null) {
		// Farbenringerl / Herrenschnapser: without all five cards of the suit the declarer loses at
		// once; four of them leave only the small chance that the talon brings the fifth.
		if (fullSuitIndex(hand, spec.needsFullSuit, namedTrump) < 0) {
			return longestFullSuitCandidate(hand, spec.needsFullSuit, namedTrump) === 4 ? 0.02 : 0;
		}
		if (isInstantWinMask(hand, spec.needsFullSuit, namedTrump)) return 1;
	}
	let fit: number;
	switch (spec.goal) {
		case 'allTricks':
			fit =
				trump >= 0
					? trumpAllTricksFit(hand, trump, outside)
					: at(ALL_TRICKS_NO_TRUMP, losers(hand, spec.order, outside));
			if (spec.lead === 'vorhand' && spec.bidders === 'others') fit *= 0.75;
			return fit;
		case 'noTricks':
			return bettlerFit(hand, outside, spec.needsAss);
		case 'schnapser':
			fit = schnapserFit(hand, trump, outside);
			return spec.bidders === 'others' ? fit * 0.65 : fit;
		case 'sixtySix':
			return normalFit(hand, namedTrump);
	}
}

/** Most cards the hand holds of one suit that could become the full suit (`trump`: trumps only). */
export function longestFullSuitCandidate(hand: number, mode: FullSuit, trump: number): number {
	if (mode === null) return 0;
	if (mode === 'trump') return trump >= 0 ? popcount(hand & SUIT_MASKS[trump]) : 0;
	return Math.max(...SUIT_MASKS.map((mask) => popcount(hand & mask)));
}

/** A rough Normalspiel strength: trumps, Asses, Zehner with their Ass, pairs. */
export function normalFit(hand: number, trump: number): number {
	let score = 0;
	for (const id of idsOf(hand)) {
		const suit = suitOf(id);
		if (suit === trump) score += 9 + POINTS[id];
		else if (rankOf(id) === 0) score += 11;
		else if (rankOf(id) === 1) score += (hand & (1 << (suit * 5))) !== 0 ? 8 : 3;
	}
	for (let suit = 0; suit < 4; suit++) {
		if ((hand & pairMask(suit)) === pairMask(suit)) score += suit === trump ? 20 : 10;
	}
	return 1 / (1 + Math.exp(-(score - 55) / 10));
}

/** How much a card is worth keeping in a trump game played for Augen (Normalspiel, Schnapser). */
function keepValue(id: number, hand: number, trump: number): number {
	const suit = suitOf(id);
	const rank = rankOf(id);
	if (suit === trump) return 22 + POINTS[id];
	if ((rank === KING || rank === OBER) && (hand & pairMask(suit)) === pairMask(suit)) return 13;
	if (rank === 0) return 16;
	if (rank === 1) return (hand & (1 << (suit * 5))) !== 0 ? 13 : 5;
	return POINTS[id] / 2;
}

/**
 * Heuristic score of keeping `kept` (6 cards) out of `eight` for a contract; higher is better.
 * The two discarded cards count for nobody, so they cannot beat the declarer's cards.
 */
export function keptScore(
	kept: number,
	eight: number,
	contract: ContractId,
	trump: number
): number {
	const spec = CONTRACTS[contract];
	const outside = FULL_MASK & ~eight;
	const contractTrump = spec.trump ? trump : -1;
	if (spec.needsFullSuit !== null) {
		// Never break the full suit: without it the contract is lost before the first card.
		if (fullSuitIndex(kept, spec.needsFullSuit, trump) < 0) return -100000;
		if (isInstantWinMask(kept, spec.needsFullSuit, trump)) return 10000;
	}
	switch (spec.goal) {
		case 'allTricks': {
			let score = -100 * losers(kept, spec.order, outside);
			if (contractTrump >= 0) score += 10 * popcount(kept & SUIT_MASKS[contractTrump]);
			for (const id of idsOf(kept)) score += STRENGTH[spec.order][id];
			return score;
		}
		case 'noTricks': {
			let score = 0;
			for (const id of idsOf(kept)) {
				score += Math.log(1 - at(BETTLER_DANGER, popcount(HIGHER.standard[id] & outside)));
			}
			for (let suit = 0; suit < 4; suit++) if ((kept & SUIT_MASKS[suit]) === 0) score += 0.3;
			return score * 10;
		}
		case 'schnapser':
		case 'sixtySix': {
			let score = 0;
			for (const id of idsOf(kept)) score += keepValue(id, kept, contractTrump);
			if (contractTrump >= 0 && (kept & SUIT_MASKS[contractTrump]) !== 0) {
				for (let suit = 0; suit < 4; suit++) {
					if (suit !== contractTrump && (kept & SUIT_MASKS[suit]) === 0) score += 5;
				}
			}
			return score;
		}
	}
}

/**
 * The best discards for a contract, best first. `options` are the allowed pairs (default: every
 * pair, keeping an Ass in an Ass-Bettler). Ties keep the order of `options`.
 */
export function rankDiscards(
	eight: number,
	contract: ContractId,
	trump: number,
	limit: number,
	options?: readonly [number, number][]
): [number, number][] {
	const pairs = options ?? allDiscards(eight, CONTRACTS[contract].needsAss);
	const scored = pairs.map((pair, index) => ({
		pair,
		index,
		score: keptScore(eight & ~(1 << pair[0]) & ~(1 << pair[1]), eight, contract, trump)
	}));
	scored.sort((a, b) => b.score - a.score || a.index - b.index);
	return scored.slice(0, limit).map((entry) => entry.pair);
}

/** Every pair of cards of `hand`; with `needsAss`, only pairs that leave an Ass. */
export function allDiscards(hand: number, needsAss: boolean): [number, number][] {
	const ids = idsOf(hand);
	const pairs: [number, number][] = [];
	for (let i = 0; i < ids.length; i++) {
		for (let j = i + 1; j < ids.length; j++) {
			const kept = hand & ~(1 << ids[i]) & ~(1 << ids[j]);
			if (!needsAss || (kept & ACE_MASK) !== 0) pairs.push([ids[i], ids[j]]);
		}
	}
	return pairs;
}

/** The heuristic best discard; the kept hand. */
export function bestKept(eight: number, contract: ContractId, trump: number): number {
	const [pair] = rankDiscards(eight, contract, trump, 1);
	return pair ? eight & ~(1 << pair[0]) & ~(1 << pair[1]) : eight;
}

/** Trump suit score of three cards: count first, then Augen. */
export function suitScores(hand: number): number[] {
	return [0, 1, 2, 3].map((suit) => {
		const cards = hand & SUIT_MASKS[suit];
		let points = 0;
		for (const id of idsOf(cards)) points += POINTS[id];
		return popcount(cards) * 100 + points;
	});
}
