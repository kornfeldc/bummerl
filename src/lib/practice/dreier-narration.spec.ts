import { describe, expect, it } from 'vitest';
import { eventsFor, type GameEvent } from '$lib/dreier';
import { card } from '$lib/dreier/test-utils';
import {
	bubbleFor,
	calloutFor,
	describeDreierEvent,
	seatSays,
	type CalloutTable
} from './dreier-narration';

const say = (event: GameEvent) => describeDreierEvent(event, 'doppeldeutsch');

describe('describeDreierEvent', () => {
	it('names the seat with the right verb form', () => {
		expect(seatSays('player', 'spielst', 'spielt')).toBe('Du spielst');
		expect(seatSays('resi', 'spielst', 'spielt')).toBe('Resi spielt');
	});

	it('announces the deal, the trump and a new deal', () => {
		expect(
			say({
				type: 'dealt',
				round: 1,
				packets: [
					{ seat: 'franz', cards: [null, null, null] },
					{ seat: 'resi', cards: [null, null, null] },
					{ seat: 'player', cards: [card('hA'), card('hK'), card('hO')] }
				],
				turnedUp: null
			})
		).toBe('Neues Spiel. Franz ist Vorhand.');
		expect(say({ type: 'trumpNamed', seat: 'player', suit: 'gruen' })).toBe(
			'Du wählst Grün als Atout.'
		);
		expect(say({ type: 'trumpTurnedUp', seat: 'resi', card: card('eO'), suit: 'eichel' })).toBe(
			'Resi schlägt auf: Eichel-Ober. Eichel ist Atout.'
		);
		expect(
			describeDreierEvent({ type: 'trumpNamed', seat: 'franz', suit: 'gruen' }, 'franzoesisch')
		).toBe('Franz wählt Pik als Atout.');
		expect(say({ type: 'redealt', seat: 'franz', dealer: 'player' })).toBe(
			'Franz lässt mit drei Untern neu geben.'
		);
	});

	it('describes the auction', () => {
		expect(say({ type: 'bid', seat: 'resi', contract: 'gang', withoutTalon: false })).toBe(
			'Resi sagt Gang an.'
		);
		expect(say({ type: 'bid', seat: 'player', contract: 'bettler', withoutTalon: true })).toBe(
			'Du sagst Bettler ohne Talon an.'
		);
		expect(say({ type: 'passed', seat: 'franz' })).toBe('Franz sagt weiter.');
		expect(say({ type: 'allPassed', seat: 'player' })).toBe(
			'Alle sagen weiter. Du spielst das Normalspiel.'
		);
		expect(
			say({ type: 'auctionWon', seat: 'resi', contract: 'zehnerloch', withoutTalon: false })
		).toBe('Resi spielt Zehnerloch.');
	});

	it('names your own talon and discards, but never another seat’s', () => {
		const taken: GameEvent = { type: 'talonTaken', seat: 'franz', cards: [card('hA'), card('sU')] };
		expect(say(eventsFor([taken], 'player')[0])).toBe('Franz nimmt den Talon.');
		expect(say({ ...taken, seat: 'player' })).toBe(
			'Du nimmst den Talon: Herz-Ass und Schelle-Unter.'
		);
		const discarded: GameEvent = {
			type: 'discarded',
			seat: 'resi',
			cards: [card('gU'), card('eU')]
		};
		expect(say(eventsFor([discarded], 'player')[0])).toBe('Resi legt zwei Karten weg.');
		expect(say({ ...discarded, seat: 'player' })).toBe('Du legst Grün-Unter und Eichel-Unter weg.');
	});

	it('describes raising, keeping, Kontra and Re', () => {
		expect(say({ type: 'raised', seat: 'player', from: 'bettler', contract: 'gang' })).toBe(
			'Du erhöhst auf den Gang.'
		);
		expect(say({ type: 'kept', seat: 'franz', contract: 'zehnerloch' })).toBe(
			'Franz bleibt beim Zehnerloch.'
		);
		expect(say({ type: 'kontra', seat: 'resi', multiplier: 2 })).toBe('Resi sagt Kontra.');
		expect(say({ type: 're', seat: 'player', multiplier: 4 })).toBe('Du sagst Re.');
		expect(say({ type: 'noDouble', seat: 'franz' })).toBe('Franz sagt weiter.');
	});

	it('describes play', () => {
		expect(say({ type: 'playStarted', leader: 'franz', contract: 'gang', multiplier: 1 })).toBe(
			'Franz spielt aus.'
		);
		expect(say({ type: 'cardPlayed', seat: 'resi', card: card('hK'), lead: true })).toBe(
			'Resi spielt Herz-König.'
		);
		expect(
			say({
				type: 'announced',
				seat: 'player',
				suit: 'eichel',
				points: 40,
				card: card('eO'),
				counted: false
			})
		).toBe('Du sagst 40 in Eichel an.');
		const trick = { index: 0, leader: 'franz' as const, winner: 'franz' as const, cards: [] };
		expect(say({ type: 'trickWon', seat: 'franz', trick, points: 21 })).toBe(
			'Stich für Franz, 21 Augen.'
		);
		expect(say({ type: 'trickWon', seat: 'player', trick, points: 4 })).toBe(
			'Stich für dich, 4 Augen.'
		);
		expect(say({ type: 'instantWin', seat: 'resi', hand: [] })).toBe(
			'Resi zeigt die Karten und gewinnt sofort.'
		);
		expect(
			say({ type: 'ringerlMissing', seat: 'franz', contract: 'farbenringerl', hand: [] })
		).toBe('Franz zeigt die Karten: keine fünf Karten einer Farbe – verloren.');
		expect(
			say({ type: 'ringerlMissing', seat: 'player', contract: 'herrenschnapser', hand: [] })
		).toBe('Du zeigst die Karten: keine fünf Atout – verloren.');
		expect(say({ type: 'claimed', seat: 'player', hand: [] })).toBe(
			'Du legst auf: das Spiel ist dir sicher.'
		);
		expect(say({ type: 'claimed', seat: 'franz', hand: [] })).toBe(
			'Franz legt auf: das Spiel ist ihm sicher.'
		);
	});
});

describe('bubbleFor', () => {
	it('shows calls at the seat', () => {
		expect(
			bubbleFor(
				{ type: 'bid', seat: 'franz', contract: 'gang', withoutTalon: true },
				'doppeldeutsch'
			)
		).toEqual({ seat: 'franz', text: 'Gang ohne Talon', tone: 'call' });
		expect(bubbleFor({ type: 'passed', seat: 'resi' }, 'doppeldeutsch')).toEqual({
			seat: 'resi',
			text: 'Weiter',
			tone: 'pass'
		});
		expect(bubbleFor({ type: 'kontra', seat: 'resi', multiplier: 2 }, 'doppeldeutsch')).toEqual({
			seat: 'resi',
			text: 'Kontra!',
			tone: 'double'
		});
		expect(
			bubbleFor({ type: 'trumpNamed', seat: 'franz', suit: 'schelle' }, 'franzoesisch')
		).toEqual({ seat: 'franz', text: 'Atout Karo', tone: 'call' });
		expect(
			bubbleFor(
				{ type: 'raised', seat: 'resi', from: 'bettler', contract: 'farbenringerl' },
				'doppeldeutsch'
			)
		).toEqual({ seat: 'resi', text: 'Farbenringerl', tone: 'call' });
		expect(bubbleFor({ type: 'claimed', seat: 'resi', hand: [] }, 'doppeldeutsch')).toEqual({
			seat: 'resi',
			text: 'Aufgelegt!',
			tone: 'call'
		});
	});

	it('shows nothing for events that are not calls', () => {
		expect(
			bubbleFor({ type: 'cardPlayed', seat: 'resi', card: card('hK'), lead: true }, 'doppeldeutsch')
		).toBeNull();
		expect(bubbleFor({ type: 'talonDealt', count: 2 }, 'doppeldeutsch')).toBeNull();
	});
});

describe('calloutFor', () => {
	const table: CalloutTable = {
		trump: 'herz',
		declarer: null,
		contractTrump: null,
		withoutTalon: false
	};
	const callout = (event: GameEvent, at: CalloutTable = table) =>
		calloutFor(event, 'doppeldeutsch', at);

	it('shows the calls of the auction large', () => {
		expect(
			callout({ type: 'bid', seat: 'franz', contract: 'bettler', withoutTalon: true })
		).toEqual({
			seat: 'franz',
			kind: 'call',
			label: 'Franz sagt an',
			title: 'Bettler',
			chips: [{ text: 'ohne Talon' }]
		});
		expect(
			callout({ type: 'bid', seat: 'player', contract: 'gang', withoutTalon: false })
		).toMatchObject({ label: 'Du sagst an', title: 'Gang', chips: [] });
		expect(
			callout({ type: 'raised', seat: 'resi', from: 'bettler', contract: 'farbenringerl' })
		).toMatchObject({ label: 'Resi erhöht auf', title: 'Farbenringerl' });
		expect(callout({ type: 'trumpNamed', seat: 'player', suit: 'gruen' })).toMatchObject({
			label: 'Du wählst Atout',
			title: 'Grün',
			suit: 'gruen'
		});
		expect(callout({ type: 'kontra', seat: 'resi', multiplier: 2 })).toMatchObject({
			kind: 'double',
			label: 'Resi sagt',
			title: 'Kontra!'
		});
		expect(callout({ type: 'talonSkipped', seat: 'franz' })).toMatchObject({
			label: 'Franz spielt',
			title: 'Ohne Talon'
		});
	});

	it('names the contract the auction ended with, and its trump', () => {
		expect(
			callout({ type: 'auctionWon', seat: 'resi', contract: 'gang', withoutTalon: false })
		).toEqual({
			seat: 'resi',
			kind: 'contract',
			label: 'Resi spielt',
			title: 'Gang',
			chips: [{ text: 'kein Atout', tone: 'muted' }]
		});
		expect(callout({ type: 'allPassed', seat: 'player' })).toEqual({
			seat: 'player',
			kind: 'contract',
			label: 'Alle weiter · Du spielst',
			title: 'Normalspiel',
			chips: [{ text: 'Atout', suit: 'herz' }]
		});
	});

	it('starts the play with the contract, its doubles and who leads', () => {
		const fixed: CalloutTable = {
			...table,
			declarer: 'franz',
			contractTrump: 'herz',
			withoutTalon: true
		};
		expect(
			callout({ type: 'playStarted', leader: 'resi', contract: 'schnapser', multiplier: 2 }, fixed)
		).toEqual({
			seat: 'franz',
			kind: 'start',
			label: 'Franz spielt',
			title: 'Schnapser',
			chips: [
				{ text: 'Atout', suit: 'herz' },
				{ text: 'ohne Talon' },
				{ text: 'Kontra', tone: 'hot' }
			],
			footer: 'Resi spielt aus'
		});
		expect(
			callout(
				{ type: 'playStarted', leader: 'player', contract: 'schnapser', multiplier: 4 },
				fixed
			)
		).toMatchObject({
			footer: 'Du spielst aus',
			chips: expect.arrayContaining([{ text: 'Re', tone: 'hot' }])
		});
	});

	it('has no callout for passes, cards and other events', () => {
		expect(callout({ type: 'passed', seat: 'franz' })).toBeNull();
		expect(callout({ type: 'noDouble', seat: 'resi' })).toBeNull();
		expect(callout({ type: 'cardPlayed', seat: 'resi', card: card('hK'), lead: true })).toBeNull();
	});
});
