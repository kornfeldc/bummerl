/**
 * German texts for the three-player table: one line per (already redacted) engine event for the
 * screen-reader live region, e.g. "Resi sagt Gang an.", and the short speech bubbles at the seats
 * ("Gang", "Weiter", "Kontra!"). Never pass events that were not run through `eventsFor`.
 */
import { cardName, suitName, type DeckStyle } from '$lib/schnapsen/cards';
import {
	CONTRACTS,
	describeResultLine,
	SEAT_NAMES,
	type ContractId,
	type GameEvent,
	type Seat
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
			if (a && b) return `Du drückst ${cardName(deck, a)} und ${cardName(deck, b)}.`;
			return `${seatSays(event.seat, 'drückst', 'drückt')} zwei Karten.`;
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
