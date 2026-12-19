/**
 * What the player may do at the three-player table, read from the player's own Dreierschnapsen
 * `SeatView` only (its `legalActions`). Pure helpers for the decision panels and the hand.
 */
import { cardKey, sameCard, type Card, type Suit } from '$lib/schnapsen/cards';
import {
	BID_CONTRACTS,
	CONTRACTS,
	type Action,
	type BidAction,
	type ContractId,
	type DiscardAction,
	type SeatView
} from '$lib/dreier';
import { suitOrder } from './hand-order';

/** The decision the player faces right now, by phase. */
export type Decision = 'trump' | 'bid' | 'talon' | 'discard' | 'raise' | 'kontra' | 're' | 'play';

/** The player's decision, or null when it is not the player's turn. */
export function playerDecision(view: SeatView): Decision | null {
	if (view.turn !== view.seat || view.legalActions.length === 0) return null;
	switch (view.phase) {
		case 'trump':
			return 'trump';
		case 'bidding':
			return 'bid';
		case 'talon':
			return 'talon';
		case 'discard':
			return 'discard';
		case 'raise':
			return 'raise';
		case 'kontra':
			return view.kontraBy === null ? 'kontra' : 're';
		case 'play':
			return 'play';
		default:
			return null;
	}
}

/** Card keys as a read-only set (picked cards, cards marked new). */
export function keySet(keys: readonly string[]): ReadonlySet<string> {
	return new Set(keys);
}

const has = (view: SeatView, type: Action['type']) =>
	view.legalActions.some((action) => action.type === type);

// Trump ----------------------------------------------------------------------------------------

/** Suits Vorhand may name, in hand-sort order (all four). */
export function trumpSuits(view: SeatView): Suit[] {
	const suits = view.legalActions.flatMap((action) =>
		action.type === 'chooseTrump' ? [action.suit] : []
	);
	return suitOrder(suits, null);
}

export const canTurnUp = (view: SeatView) => has(view, 'turnUp');

/** True when Vorhand holds three Unter and may ask for a new deal. */
export const canRedeal = (view: SeatView) => has(view, 'redeal');

// Bidding --------------------------------------------------------------------------------------

/** A contract the player may still announce, with the variants that beat the highest bid. */
export interface BidChoice {
	contract: ContractId;
	name: string;
	/** Base value; ohne Talon adds 1. */
	value: number;
	/** May be announced "mit Talon". */
	withTalon: boolean;
	/** May be announced "ohne Talon". */
	withoutTalon: boolean;
}

/** Every contract the player may announce now, ordered by value. */
export function bidChoices(view: SeatView): BidChoice[] {
	const found = new Map<ContractId, BidChoice>();
	for (const action of view.legalActions) {
		if (action.type !== 'bid') continue;
		const contract = CONTRACTS[action.contract];
		const choice = found.get(action.contract) ?? {
			contract: action.contract,
			name: contract.name,
			value: contract.value,
			withTalon: false,
			withoutTalon: false
		};
		if (action.withoutTalon) choice.withoutTalon = true;
		else choice.withTalon = true;
		found.set(action.contract, choice);
	}
	return BID_CONTRACTS.flatMap((id) => {
		const choice = found.get(id);
		return choice ? [choice] : [];
	});
}

/** Value of a bid as announced: base value, plus 1 ohne Talon. */
export function bidValue(choice: Pick<BidChoice, 'value'>, withoutTalon: boolean): number {
	return choice.value + (withoutTalon ? 1 : 0);
}

/**
 * Whether the bid needs the "ohne Talon" switch: `on` when the contract may only be announced
 * ohne Talon, `off` when only mit Talon, `either` otherwise.
 */
export function talonNeed(choice: BidChoice): 'on' | 'off' | 'either' {
	if (choice.withTalon && choice.withoutTalon) return 'either';
	return choice.withoutTalon ? 'on' : 'off';
}

/** The bid for a picked contract and the switch, or null when that variant is not allowed. */
export function bidAction(
	choices: readonly BidChoice[],
	contract: ContractId,
	withoutTalon: boolean
): BidAction | null {
	const choice = choices.find((candidate) => candidate.contract === contract);
	if (!choice || (withoutTalon ? !choice.withoutTalon : !choice.withTalon)) return null;
	return { type: 'bid', contract, withoutTalon };
}

/** True when the switch "ohne Talon (+1)" changes anything: some contract allows both variants. */
export function offersWithoutTalon(choices: readonly BidChoice[]): boolean {
	return choices.some((choice) => choice.withoutTalon);
}

/** "Gang", "Gang ohne Talon". */
export function contractLabel(contract: ContractId, withoutTalon: boolean): string {
	return `${CONTRACTS[contract].name}${withoutTalon ? ' ohne Talon' : ''}`;
}

// Talon, discard and raise -----------------------------------------------------------------------

/** Everyone passed and the player (Vorhand) chooses: take the talon or play without it. */
export const canChooseTalon = (view: SeatView) => has(view, 'takeTalon');

/** Every allowed discard as a pair of card keys. */
function discardPairs(view: SeatView): [string, string][] {
	return view.legalActions.flatMap((action): [string, string][] =>
		action.type === 'discard' ? [[cardKey(action.cards[0]), cardKey(action.cards[1])]] : []
	);
}

/**
 * Cards a tap may pick or unpick while discarding. With nothing picked: every card that is part of
 * an allowed pair. With one picked: that card and every card it may be discarded with. With two
 * picked: only those two (tap one to put it back).
 */
export function pickableDiscards(view: SeatView, picked: readonly string[]): Set<string> {
	const pairs = discardPairs(view);
	if (picked.length >= 2) return new Set(picked.slice(0, 2));
	if (picked.length === 1) {
		const [first] = picked;
		const keys = new Set([first]);
		for (const [a, b] of pairs) {
			if (a === first) keys.add(b);
			if (b === first) keys.add(a);
		}
		return keys;
	}
	return new Set(pairs.flat());
}

/** The picked keys after tapping `key` (picking at most two). */
export function togglePick(view: SeatView, picked: readonly string[], key: string): string[] {
	if (picked.includes(key)) return picked.filter((other) => other !== key);
	if (!pickableDiscards(view, picked).has(key)) return [...picked];
	return [...picked, key];
}

/** The discard of the two picked cards, or null unless exactly two allowed cards are picked. */
export function discardAction(view: SeatView, picked: readonly string[]): DiscardAction | null {
	if (picked.length !== 2) return null;
	const action = view.legalActions.find(
		(candidate) =>
			candidate.type === 'discard' &&
			picked.includes(cardKey(candidate.cards[0])) &&
			picked.includes(cardKey(candidate.cards[1]))
	);
	return action?.type === 'discard' ? action : null;
}

/** Contracts the declarer may raise to after discarding, by value. */
export function raiseChoices(view: SeatView): ContractId[] {
	return view.legalActions.flatMap((action) => (action.type === 'raise' ? [action.contract] : []));
}

// Play -----------------------------------------------------------------------------------------

export interface AnnounceOption {
	suit: Suit;
	points: 20 | 40;
}

/** Pairs the player may announce now (on lead), the 40 first, then in hand-sort suit order. */
export function announceOptions(view: SeatView): AnnounceOption[] {
	const suits = new Set<Suit>();
	for (const action of view.legalActions) {
		if (action.type === 'play' && action.announce) suits.add(action.card.suit);
	}
	return suitOrder(suits, view.trump).map((suit) => ({
		suit,
		points: suit === view.trump ? 40 : 20
	}));
}

/**
 * Keys of the cards a tap may play. While announcing a pair only its König and Ober count; a plain
 * tap on them plays without announcing.
 */
export function playableKeys(view: SeatView, announceSuit: Suit | null): Set<string> {
	const keys = new Set<string>();
	for (const action of view.legalActions) {
		if (action.type !== 'play') continue;
		const announcing = Boolean(action.announce);
		if (announceSuit === null ? !announcing : announcing && action.card.suit === announceSuit) {
			keys.add(cardKey(action.card));
		}
	}
	return keys;
}

/** The action for tapping `card` in play, or null when that card may not be played now. */
export function actionForCard(
	view: SeatView,
	card: Card,
	announceSuit: Suit | null
): Action | null {
	const announce = announceSuit !== null;
	if (announce && card.suit !== announceSuit) return null;
	const action = view.legalActions.find(
		(candidate) =>
			candidate.type === 'play' &&
			sameCard(candidate.card, card) &&
			Boolean(candidate.announce) === announce
	);
	return action ?? null;
}
