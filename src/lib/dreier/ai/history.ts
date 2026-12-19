/**
 * What a seat can infer from the public trick history. The view lists every card played in order
 * (`played`); with the contract's first lead and the trick-winner rule, the seat of every card is
 * known, as at a real table where every seat sees every trick.
 *
 * Inferences under the follow rules (`legalFollowCards`):
 * - not following the led suit: void in it; in a trump contract also void in trump unless trumping;
 * - following but not beating a trick won by the led suit: no higher card of that suit;
 * - trumping a trumped trick without overtrumping: no higher trump.
 */
import { cardPoints } from '$lib/schnapsen/cards';
import {
	CONTRACTS,
	rankStrength,
	seatsFrom,
	trickWinner,
	type PlayedCard,
	type Seat
} from '../rules';
import type { SeatView } from '../view';
import { cardId, seatIndex, suitIndex } from './model';
import type { PlayPosition } from './solver';

export interface HistoryTrick {
	leader: Seat;
	/** Null for the trick still on the table. */
	winner: Seat | null;
	cards: PlayedCard[];
}

/** Every completed trick, then the current trick (if any card is on the table). */
export function playHistory(view: SeatView): HistoryTrick[] {
	if (view.contract === null || view.declarer === null) return [];
	const contract = CONTRACTS[view.contract];
	const trump = view.contractTrump;
	let leader: Seat = contract.lead === 'vorhand' ? view.roles.vorhand : view.declarer;
	const tricks: HistoryTrick[] = [];
	for (let i = 0; i < view.trickCount; i++) {
		const seats = seatsFrom(leader);
		const cards = view.played
			.slice(i * 3, i * 3 + 3)
			.map((card, j): PlayedCard => ({ seat: seats[j], card }));
		const winner = trickWinner(cards, trump, contract.order);
		tricks.push({ leader, winner, cards });
		leader = winner;
	}
	if (view.trick.length > 0) {
		tricks.push({ leader: view.trick[0].seat, winner: null, cards: [...view.trick] });
	}
	return tricks;
}

/** Trick points and trick counts of both sides from the history. */
export interface SideTally {
	declarerPoints: number;
	defenderPoints: number;
	declarerTricks: number;
	defenderTricks: number;
}

export function sideTally(view: SeatView, history: readonly HistoryTrick[]): SideTally {
	const tally: SideTally = {
		declarerPoints: 0,
		defenderPoints: 0,
		declarerTricks: 0,
		defenderTricks: 0
	};
	for (const trick of history) {
		if (trick.winner === null) continue;
		const points = trick.cards.reduce((sum, p) => sum + cardPoints(p.card), 0);
		if (trick.winner === view.declarer) {
			tally.declarerPoints += points;
			tally.declarerTricks++;
		} else {
			tally.defenderPoints += points;
			tally.defenderTricks++;
		}
	}
	return tally;
}

/**
 * Per seat index and suit index: the highest strength (in the contract's card order) a card of that
 * suit in the seat's hand may still have. 0 means void, 5 means no restriction.
 */
export type SuitCaps = number[][];

export function noCaps(): SuitCaps {
	return [0, 1, 2].map(() => [5, 5, 5, 5]);
}

/** Caps from the follow rules; `beatCaps: false` keeps only the voids. */
export function followCaps(
	view: SeatView,
	history: readonly HistoryTrick[],
	beatCaps = true
): SuitCaps {
	const caps = noCaps();
	if (view.contract === null) return caps;
	const order = CONTRACTS[view.contract].order;
	const trump = view.contractTrump;
	const trumpIndex = suitIndex(trump);
	const strength = (rank: PlayedCard['card']['rank']) => rankStrength(rank, order);
	for (const trick of history) {
		const led = trick.cards[0].card.suit;
		const ledIndex = suitIndex(led);
		let best = trick.cards[0].card;
		for (let i = 1; i < trick.cards.length; i++) {
			const { seat, card } = trick.cards[i];
			const seatCaps = caps[seatIndex(seat)];
			if (card.suit !== led) {
				seatCaps[ledIndex] = 0;
				if (trump !== null && card.suit !== trump) seatCaps[trumpIndex] = 0;
				if (
					beatCaps &&
					trump !== null &&
					card.suit === trump &&
					best.suit === trump &&
					strength(card.rank) < strength(best.rank)
				) {
					seatCaps[trumpIndex] = Math.min(seatCaps[trumpIndex], strength(best.rank));
				}
			} else if (beatCaps && best.suit === led && strength(card.rank) < strength(best.rank)) {
				seatCaps[ledIndex] = Math.min(seatCaps[ledIndex], strength(best.rank));
			}
			const beatsBest =
				card.suit === best.suit
					? strength(card.rank) > strength(best.rank)
					: trump !== null && card.suit === trump;
			if (beatsBest) best = card;
		}
	}
	return caps;
}

/** Card ids that are known to lie in a seat's hand: the unplayed half of each announced pair. */
export function announcedPairCards(view: SeatView): Map<number, Seat> {
	const known = new Map<number, Seat>();
	const played = new Set(view.played.map(cardId));
	for (const [seat, list] of Object.entries(view.announcements) as [
		Seat,
		SeatView['announcements'][Seat]
	][]) {
		if (seat === view.seat) continue;
		for (const announcement of list) {
			for (const rank of ['K', 'O'] as const) {
				const id = cardId({ suit: announcement.suit, rank });
				if (!played.has(id)) known.set(id, seat);
			}
		}
	}
	return known;
}

/**
 * The public part of the solver position in the play phase: leader, trick, trick count, both
 * sides' trick points and tricks, and all announcements. Hands are left empty for the caller.
 */
export function publicPosition(view: SeatView): PlayPosition {
	const declarer = seatIndex(view.declarer as Seat);
	const tally = sideTally(view, playHistory(view));
	let declarerAnnounced = 0;
	let defenderAnnounced = 0;
	let declarer20 = false;
	let declarer40 = false;
	for (const seat of Object.keys(view.announcements) as Seat[]) {
		for (const a of view.announcements[seat]) {
			if (seatIndex(seat) === declarer) {
				declarerAnnounced += a.points;
				if (a.points === 40) declarer40 = true;
				else declarer20 = true;
			} else defenderAnnounced += a.points;
		}
	}
	return {
		hands: [0, 0, 0],
		leader: seatIndex(view.leader as Seat),
		trick: view.trick.map((p) => cardId(p.card)),
		tricksDone: view.trickCount,
		...tally,
		declarerAnnounced,
		defenderAnnounced,
		declarer20,
		declarer40
	};
}
