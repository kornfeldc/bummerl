/**
 * Soft evidence about hidden hands, used to accept or reject sampled layouts:
 * - `contract` (mittel and schwer): the declarer's hand fits the contract he plays (squared fit
 *   for an announced contract, a Normalspiel strength for Vorhand's Normalspiel), an Ass-Bettler
 *   declarer holds an Ass, a Farbenringerl/Herrenschnapser being played holds its full suit (and
 *   no instant win), and a declarer who took the talon threw two of his weakest cards;
 * - `auction` (schwer): additionally every bid and pass of the other seats. A bid makes hands that
 *   fit it likelier; a pass makes hands with an obvious higher contract less likely.
 * Hands at bidding time are reconstructed as the current hand plus the cards the seat played (a
 * declarer who took the talon is judged by his final hand only). Without this evidence, sampled
 * declarer hands are far weaker than the hands people really announce contracts with.
 */
import {
	BID_CONTRACTS,
	bidBeats,
	CONTRACTS,
	mayBid,
	roleOf,
	type Bid,
	type ContractId
} from '../rules';
import type { SeatView } from '../view';
import { allDiscards, contractFit, keptScore, normalFit } from './evaluate';
import { playHistory } from './history';
import {
	ACE_MASK,
	cardId,
	fullSuitIndex,
	isInstantWinMask,
	popcount,
	seatIndex,
	suitIndex
} from './model';
import type { Accept, World } from './sampling';

export type Evidence = 'contract' | 'auction';

/** How sharply a worse-than-best discard (in `keptScore` units) makes a layout less likely. */
const DISCARD_TEMPERATURE = 10;

/** Cards each seat index has played so far. */
export function playedBySeat(view: SeatView): [number, number, number] {
	const played: [number, number, number] = [0, 0, 0];
	for (const trick of playHistory(view)) {
		for (const { seat, card } of trick.cards) played[seatIndex(seat)] |= 1 << cardId(card);
	}
	return played;
}

/** Contracts with an obvious hand shape that a passing seat would likely have bid. */
const OBVIOUS: readonly ContractId[] = BID_CONTRACTS.filter((id) => id !== 'assBettler');

/** The acceptance function for sampled worlds, or undefined when nothing is known. */
export function evidenceAccept(view: SeatView, evidence: Evidence): Accept | undefined {
	const trump = suitIndex(view.trump);
	const me = seatIndex(view.seat);
	const played = playedBySeat(view);
	const factors: ((world: World) => number)[] = [];

	const declarer = view.declarer === null ? -1 : seatIndex(view.declarer);
	const contract = view.contract;
	if (declarer >= 0 && declarer !== me && contract !== null) {
		const { needsAss, needsFullSuit } = CONTRACTS[contract];
		const withoutTalon = view.withoutTalon;
		const playing = view.phase === 'play';
		factors.push((world) => {
			const hand = world.hands[declarer] | played[declarer];
			if (needsAss && (hand & ACE_MASK) === 0) return 0;
			// A Farbenringerl or Herrenschnapser that is played holds its full suit, but not an
			// instant win (that would have ended the game before the first card).
			if (playing && needsFullSuit !== null) {
				if (fullSuitIndex(hand, needsFullSuit, trump) < 0) return 0;
				if (isInstantWinMask(hand, needsFullSuit, trump)) return 0;
			}
			if (contract === 'normal') {
				// Vorhand named trump and kept the best 6 of 8 cards (or felt strong enough without).
				const fit = normalFit(hand, trump);
				return 0.05 + 0.95 * (withoutTalon ? fit * fit : fit);
			}
			const fit = contractFit(hand, contract, trump);
			return 0.002 + 0.998 * fit * fit;
		});
	}

	if (evidence === 'auction') {
		let highest: Bid | null = null;
		for (const entry of view.auction) {
			const seat = seatIndex(entry.seat);
			const before = highest;
			if (entry.contract !== null) {
				highest = { seat: entry.seat, contract: entry.contract, withoutTalon: entry.withoutTalon };
			}
			if (seat === me || (seat === declarer && view.talonTaken)) continue;
			const bid = entry.contract;
			if (bid !== null) {
				const needsAss = CONTRACTS[bid].needsAss;
				factors.push((world) => {
					const hand = world.hands[seat] | played[seat];
					if (popcount(hand) !== 6) return 1;
					if (needsAss && (hand & ACE_MASK) === 0) return 0;
					return 0.2 + 0.8 * contractFit(hand, bid, trump);
				});
			} else {
				const role = roleOf(view.dealer, entry.seat);
				const open = OBVIOUS.filter(
					(id) =>
						mayBid(id, role) &&
						bidBeats({ seat: entry.seat, contract: id, withoutTalon: true }, before, view.dealer)
				);
				if (open.length === 0) continue;
				factors.push((world) => {
					const hand = world.hands[seat] | played[seat];
					if (popcount(hand) !== 6) return 1;
					let best = 0;
					for (const id of open) best = Math.max(best, contractFit(hand, id, trump));
					return 1 - 0.7 * best;
				});
			}
		}
	}

	// A declarer who took the talon kept his best six cards: the two dead cards should be among
	// the cards a sensible discard gives away (for the contract he held when discarding).
	if (declarer >= 0 && declarer !== me && view.talonTaken && view.discardCount === 2) {
		const discardContract: ContractId = view.highestBid?.contract ?? 'normal';
		const needsAss = CONTRACTS[discardContract].needsAss;
		factors.push((world) => {
			const kept = world.hands[declarer] | played[declarer];
			const eight = kept | world.pile;
			let best = -Infinity;
			for (const [a, b] of allDiscards(eight, needsAss)) {
				const score = keptScore(eight & ~(1 << a) & ~(1 << b), eight, discardContract, trump);
				if (score > best) best = score;
			}
			const actual = keptScore(kept, eight, discardContract, trump);
			return Math.exp(-(best - actual) / DISCARD_TEMPERATURE);
		});
	}

	if (factors.length === 0) return undefined;
	return (world, floor = 0) => {
		let weight = 1;
		for (const factor of factors) {
			weight *= factor(world);
			if (weight <= floor) return 0;
		}
		return weight;
	};
}
