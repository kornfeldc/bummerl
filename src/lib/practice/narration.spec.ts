import { describe, expect, it } from 'vitest';
import { card } from '$lib/schnapsen/test-utils';
import { describeEvent } from './narration';

describe('describeEvent', () => {
	it('announces the computer’s card in the chosen deck', () => {
		const event = { type: 'cardPlayed', seat: 'computer', card: card('hK'), lead: true } as const;
		expect(describeEvent(event, 'doppeldeutsch')).toBe('Resi spielt Herz-König.');
		expect(describeEvent({ ...event, card: card('gO') }, 'franzoesisch')).toBe(
			'Resi spielt Pik-Dame.'
		);
	});

	it('describes announcements, closing and tricks', () => {
		expect(
			describeEvent(
				{
					type: 'announced',
					seat: 'computer',
					suit: 'eichel',
					points: 40,
					card: card('eO'),
					counted: true
				},
				'doppeldeutsch'
			)
		).toBe('Resi sagt 40 in Eichel an.');
		expect(
			describeEvent(
				{ type: 'talonClosed', seat: 'player', opponentHadTrick: false },
				'doppeldeutsch'
			)
		).toBe('Du drehst zu.');
		expect(
			describeEvent(
				{
					type: 'trickWon',
					seat: 'player',
					trick: { leader: 'computer', lead: card('sU'), follow: card('sA') },
					points: 13
				},
				'doppeldeutsch'
			)
		).toBe('Stich für dich, 13 Augen.');
	});

	it('calls the computer Resi', () => {
		expect(
			describeEvent(
				{
					type: 'trickWon',
					seat: 'computer',
					trick: { leader: 'player', lead: card('sU'), follow: card('sA') },
					points: 13
				},
				'doppeldeutsch'
			)
		).toBe('Stich für Resi, 13 Augen.');
		expect(
			describeEvent(
				{ type: 'talonClosed', seat: 'computer', opponentHadTrick: true },
				'doppeldeutsch'
			)
		).toBe('Resi dreht zu.');
		expect(
			describeEvent({ type: 'announcementsCounted', seat: 'computer', points: 20 }, 'doppeldeutsch')
		).toBe('Die Ansagen von Resi zählen jetzt.');
	});

	it('names only the player’s own draw, and the computer’s draw only for the open trump card', () => {
		expect(
			describeEvent(
				{
					type: 'cardsDrawn',
					draws: [
						{ seat: 'computer', card: null, trumpCard: false },
						{ seat: 'player', card: card('gA'), trumpCard: false }
					]
				},
				'doppeldeutsch'
			)
		).toBe('Du ziehst Grün-Ass.');
		expect(
			describeEvent(
				{
					type: 'cardsDrawn',
					draws: [
						{ seat: 'player', card: card('gA'), trumpCard: false },
						{ seat: 'computer', card: card('h10'), trumpCard: true }
					]
				},
				'doppeldeutsch'
			)
		).toBe('Du ziehst Grün-Ass. Resi zieht den Atout Herz-Zehner.');
		expect(
			describeEvent(
				{ type: 'cardsDrawn', draws: [{ seat: 'computer', card: null, trumpCard: false }] },
				'doppeldeutsch'
			)
		).toBeNull();
	});
});
