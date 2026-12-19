/**
 * German lines for the screen-reader live region, one per (already redacted) engine event,
 * e.g. "Computer spielt Herz-König.". Never pass events that were not run through `eventsFor`.
 */
import { cardName, suitName, type DeckStyle } from '$lib/schnapsen/cards';
import type { GameEvent } from '$lib/schnapsen/game';
import { describeResult } from '$lib/schnapsen/result';

export function describeEvent(event: GameEvent, deck: DeckStyle): string | null {
	const you = 'seat' in event && event.seat === 'player';
	switch (event.type) {
		case 'trumpExchanged':
			return you
				? `Du tauschst den Atout und nimmst ${cardName(deck, event.took)}.`
				: `Computer tauscht den Atout und nimmt ${cardName(deck, event.took)}.`;
		case 'talonClosed':
			return you ? 'Du drehst zu.' : 'Computer dreht zu.';
		case 'announced': {
			const pair = `${event.points} in ${suitName(deck, event.suit)}`;
			return you ? `Du sagst ${pair} an.` : `Computer sagt ${pair} an.`;
		}
		case 'cardPlayed':
			return you
				? `Du spielst ${cardName(deck, event.card)}.`
				: `Computer spielt ${cardName(deck, event.card)}.`;
		case 'trickWon':
			return you
				? `Stich für dich, ${event.points} Augen.`
				: `Stich für den Computer, ${event.points} Augen.`;
		case 'announcementsCounted':
			return you
				? `Deine Ansagen zählen jetzt: ${event.points} Augen.`
				: 'Die Ansagen des Computers zählen jetzt.';
		case 'cardsDrawn': {
			const own = event.draws.find((draw) => draw.seat === 'player' && draw.card);
			const trump = event.draws.find((draw) => draw.seat === 'computer' && draw.trumpCard);
			const parts = [
				own?.card ? `Du ziehst ${cardName(deck, own.card)}.` : null,
				trump?.card ? `Computer zieht den Atout ${cardName(deck, trump.card)}.` : null
			].filter(Boolean);
			return parts.length > 0 ? parts.join(' ') : null;
		}
		case 'gameOver':
			return `${describeResult(event.result)}.`;
	}
}
