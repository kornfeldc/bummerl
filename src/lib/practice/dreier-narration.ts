/**
 * German texts for the three-player table: one line per (already redacted) engine event for the
 * screen-reader live region, e.g. "Resi sagt Gang an.", the short speech bubbles at the seats
 * ("Gang", "Weiter", "Kontra!") and the big callouts in the middle of the table ("Franz sagt an:
 * Bettler"). Never pass events that were not run through `eventsFor`.
 */
import { cardName, suitName, type DeckStyle, type Suit } from '$lib/schnapsen/cards';
import {
	CONTRACTS,
	describeResultLine,
	SEAT_NAMES,
	type ContractId,
	type GameEvent,
	type Seat,
	type SeatView
} from '$lib/dreier';
import { contractLabel } from './dreier-actions';

/** "Resi spielt", "Du spielst": the seat's name with the verb in the right person. */
export function seatSays(seat: Seat, du: string, er: string): string {
	return `${SEAT_NAMES[seat]} ${seat === 'player' ? du : er}`;
}

/** "den Gang", "das Zehnerloch". */
const accusative = (contract: ContractId) => CONTRACTS[contract].accusative;

/** "beim Bettler", "beim Zehnerloch" (every contract is der or das). */
const atContract = (contract: ContractId) => `beim ${CONTRACTS[contract].name}`;

export function describeDreierEvent(event: GameEvent, deck: DeckStyle): string | null {
	switch (event.type) {
		case 'dealt': {
			if (event.round === 2) return null;
			const vorhand = event.packets[0]?.seat;
			if (!vorhand) return null;
			return `Neues Spiel. ${seatSays(vorhand, 'bist', 'ist')} Vorhand.`;
		}
		case 'talonDealt':
		case 'announcementsCounted':
			return null;
		case 'trumpNamed':
			return `${seatSays(event.seat, 'wählst', 'wählt')} ${suitName(deck, event.suit)} als Atout.`;
		case 'trumpTurnedUp':
			return `${seatSays(event.seat, 'schlägst', 'schlägt')} auf: ${cardName(deck, event.card)}. ${suitName(deck, event.suit)} ist Atout.`;
		case 'redealt':
			return `${seatSays(event.seat, 'lässt', 'lässt')} mit drei Untern neu geben.`;
		case 'bid':
			return `${seatSays(event.seat, 'sagst', 'sagt')} ${contractLabel(event.contract, event.withoutTalon)} an.`;
		case 'passed':
			return `${seatSays(event.seat, 'sagst', 'sagt')} weiter.`;
		case 'auctionWon':
			return `${seatSays(event.seat, 'spielst', 'spielt')} ${contractLabel(event.contract, event.withoutTalon)}.`;
		case 'allPassed':
			return `Alle sagen weiter. ${seatSays(event.seat, 'spielst', 'spielt')} das Normalspiel.`;
		case 'talonTaken': {
			const [a, b] = event.cards;
			if (a && b) return `Du nimmst den Talon: ${cardName(deck, a)} und ${cardName(deck, b)}.`;
			return `${seatSays(event.seat, 'nimmst', 'nimmt')} den Talon.`;
		}
		case 'talonSkipped':
			return `${seatSays(event.seat, 'spielst', 'spielt')} ohne Talon.`;
		case 'discarded': {
			const [a, b] = event.cards;
			if (a && b) return `Du legst ${cardName(deck, a)} und ${cardName(deck, b)} weg.`;
			return `${seatSays(event.seat, 'legst', 'legt')} zwei Karten weg.`;
		}
		case 'raised':
			return `${seatSays(event.seat, 'erhöhst', 'erhöht')} auf ${accusative(event.contract)}.`;
		case 'kept':
			return `${seatSays(event.seat, 'bleibst', 'bleibt')} ${atContract(event.contract)}.`;
		case 'contractFixed':
			return null;
		case 'kontra':
			return `${seatSays(event.seat, 'sagst', 'sagt')} Kontra.`;
		case 're':
			return `${seatSays(event.seat, 'sagst', 'sagt')} Re.`;
		case 'noDouble':
			return `${seatSays(event.seat, 'sagst', 'sagt')} weiter.`;
		case 'playStarted':
			return `${seatSays(event.leader, 'spielst', 'spielt')} aus.`;
		case 'instantWin':
			return `${seatSays(event.seat, 'zeigst', 'zeigt')} die Karten und ${event.seat === 'player' ? 'gewinnst' : 'gewinnt'} sofort.`;
		case 'ringerlMissing':
			return `${seatSays(event.seat, 'zeigst', 'zeigt')} die Karten: ${
				CONTRACTS[event.contract].needsFullSuit === 'trump'
					? 'keine fünf Atout'
					: 'keine fünf Karten einer Farbe'
			} – verloren.`;
		case 'claimed':
			return `${seatSays(event.seat, 'legst', 'legt')} auf: das Spiel ist ${event.seat === 'player' ? 'dir' : 'ihm'} sicher.`;
		case 'announced':
			return `${seatSays(event.seat, 'sagst', 'sagt')} ${event.points} in ${suitName(deck, event.suit)} an.`;
		case 'cardPlayed':
			return `${seatSays(event.seat, 'spielst', 'spielt')} ${cardName(deck, event.card)}.`;
		case 'trickWon':
			return event.seat === 'player'
				? `Stich für dich, ${event.points} Augen.`
				: `Stich für ${SEAT_NAMES[event.seat]}, ${event.points} Augen.`;
		case 'gameOver':
			return `${describeResultLine(event.result)}.`;
	}
}

/** How a speech bubble looks: a call (contract), a pass, or a double (Kontra, Re). */
export type BubbleTone = 'call' | 'pass' | 'double';

export interface BubbleText {
	seat: Seat;
	text: string;
	tone: BubbleTone;
}

/** The speech bubble for a call at a seat, or null for events that are not calls. */
export function bubbleFor(event: GameEvent, deck: DeckStyle): BubbleText | null {
	switch (event.type) {
		case 'trumpNamed':
			return { seat: event.seat, text: `Atout ${suitName(deck, event.suit)}`, tone: 'call' };
		case 'trumpTurnedUp':
			return { seat: event.seat, text: 'Aufgeschlagen', tone: 'call' };
		case 'redealt':
			return { seat: event.seat, text: 'Neu geben', tone: 'call' };
		case 'bid':
			return {
				seat: event.seat,
				text: contractLabel(event.contract, event.withoutTalon),
				tone: 'call'
			};
		case 'passed':
		case 'noDouble':
			return { seat: event.seat, text: 'Weiter', tone: 'pass' };
		case 'talonSkipped':
			return { seat: event.seat, text: 'Ohne Talon', tone: 'call' };
		case 'raised':
			return { seat: event.seat, text: CONTRACTS[event.contract].name, tone: 'call' };
		case 'kontra':
			return { seat: event.seat, text: 'Kontra!', tone: 'double' };
		case 're':
			return { seat: event.seat, text: 'Re!', tone: 'double' };
		case 'claimed':
			return { seat: event.seat, text: 'Aufgelegt!', tone: 'call' };
		default:
			return null;
	}
}

/**
 * How a callout looks: an announcement in the auction, a Kontra or Re, the contract the auction
 * ended with, or the start of play (contract and who leads). The last two fly into the banner.
 */
export type CalloutKind = 'call' | 'double' | 'contract' | 'start';

export interface CalloutChip {
	text: string;
	suit?: Suit;
	tone?: 'muted' | 'hot';
}

export interface CalloutText {
	/** Who speaks; the callout comes out of this seat's cards. */
	seat: Seat;
	kind: CalloutKind;
	/** "Franz sagt an". */
	label: string;
	/** "Bettler", shown large. */
	title: string;
	/** A suit icon before the title (the trump just named). */
	suit?: Suit;
	chips: CalloutChip[];
	/** "Resi spielt aus". */
	footer?: string;
}

/** What the table showed before the event; the contract callouts take trump and declarer from it. */
export type CalloutTable = Pick<SeatView, 'trump' | 'declarer' | 'contractTrump' | 'withoutTalon'>;

function contractChips(
	trump: Suit | null,
	withoutTalon: boolean,
	double: 'Kontra' | 'Re' | null
): CalloutChip[] {
	const chips: CalloutChip[] = [
		trump ? { text: 'Atout', suit: trump } : { text: 'kein Atout', tone: 'muted' }
	];
	if (withoutTalon) chips.push({ text: 'ohne Talon' });
	if (double) chips.push({ text: double, tone: 'hot' });
	return chips;
}

/** The big callout in the middle of the table for an announcement, or null for other events. */
export function calloutFor(
	event: GameEvent,
	deck: DeckStyle,
	table: CalloutTable
): CalloutText | null {
	switch (event.type) {
		case 'trumpNamed':
			return {
				seat: event.seat,
				kind: 'call',
				label: seatSays(event.seat, 'wählst Atout', 'wählt Atout'),
				title: suitName(deck, event.suit),
				suit: event.suit,
				chips: []
			};
		case 'redealt':
			return {
				seat: event.seat,
				kind: 'call',
				label: `${seatSays(event.seat, 'hast', 'hat')} drei Unter`,
				title: 'Neu geben',
				chips: []
			};
		case 'bid':
			return {
				seat: event.seat,
				kind: 'call',
				label: seatSays(event.seat, 'sagst an', 'sagt an'),
				title: CONTRACTS[event.contract].name,
				chips: event.withoutTalon ? [{ text: 'ohne Talon' }] : []
			};
		case 'talonSkipped':
			return {
				seat: event.seat,
				kind: 'call',
				label: seatSays(event.seat, 'spielst', 'spielt'),
				title: 'Ohne Talon',
				chips: []
			};
		case 'raised':
			return {
				seat: event.seat,
				kind: 'call',
				label: seatSays(event.seat, 'erhöhst auf', 'erhöht auf'),
				title: CONTRACTS[event.contract].name,
				chips: []
			};
		case 'kontra':
		case 're':
			return {
				seat: event.seat,
				kind: 'double',
				label: seatSays(event.seat, 'sagst', 'sagt'),
				title: event.type === 'kontra' ? 'Kontra!' : 'Re!',
				chips: []
			};
		case 'auctionWon':
		case 'allPassed': {
			const contract: ContractId = event.type === 'allPassed' ? 'normal' : event.contract;
			const withoutTalon = event.type === 'auctionWon' && event.withoutTalon;
			const plays = seatSays(event.seat, 'spielst', 'spielt');
			return {
				seat: event.seat,
				kind: 'contract',
				label: event.type === 'allPassed' ? `Alle weiter · ${plays}` : plays,
				title: CONTRACTS[contract].name,
				chips: contractChips(CONTRACTS[contract].trump ? table.trump : null, withoutTalon, null)
			};
		}
		case 'playStarted': {
			if (table.declarer === null) return null;
			const double = event.multiplier === 4 ? 'Re' : event.multiplier === 2 ? 'Kontra' : null;
			return {
				seat: table.declarer,
				kind: 'start',
				label: seatSays(table.declarer, 'spielst', 'spielt'),
				title: CONTRACTS[event.contract].name,
				chips: contractChips(table.contractTrump, table.withoutTalon, double),
				footer: seatSays(event.leader, 'spielst aus', 'spielt aus')
			};
		}
		default:
			return null;
	}
}
