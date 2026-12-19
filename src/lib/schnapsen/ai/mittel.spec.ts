import { describe, expect, it } from 'vitest';
import { position, card } from '../test-utils';
import { viewFor } from '../view';
import { chooseAction } from './mittel';

const decide = (state: Parameters<typeof viewFor>[0]) => chooseAction(viewFor(state, 'computer'));

describe('mittel', () => {
	it('always swaps in the trump Unter first', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eO gA g10',
			leader: 'computer',
			hands: { computer: 'hU sA s10 gK gO', player: 'eA e10 eK sK sO' }
		});
		expect(decide(state)).toEqual({ type: 'exchangeTrump' });
	});

	it('announces on lead, preferring the 40, and leads the Ober', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hU',
			talon: 'eO gA g10',
			leader: 'computer',
			hands: { computer: 'gK gO hK hO sA', player: 'eA e10 eK sK sO' }
		});
		expect(decide(state)).toEqual({ type: 'play', card: card('hO'), announce: true });
	});

	it('wins with the cheapest higher card of the led suit', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eO gA g10',
			leader: 'player',
			lead: 'sK',
			hands: { computer: 'sA s10 hU gU eU', player: 'eA e10 sO gK' }
		});
		expect(decide(state)).toEqual({ type: 'play', card: card('s10') });
	});

	it('trumps an Ass with its cheapest trump', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hA',
			talon: 'eO gA g10',
			leader: 'player',
			lead: 'sA',
			hands: { computer: 'hU hK gU eU e10', player: 'eA s10 sO gK' }
		});
		expect(decide(state)).toEqual({ type: 'play', card: card('hU') });
	});

	it('does not trump a König, it throws its cheapest card', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'g10 sO sU',
			leader: 'player',
			lead: 'sK',
			hands: { computer: 'hU gU eO e10 gK', player: 'hO gO eK eU' },
			rest: 'player'
		});
		expect(decide(state)).toEqual({ type: 'play', card: card('gU') });
	});

	it('takes any trick that reaches 66', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'g10 sO sU',
			leader: 'player',
			lead: 'sK',
			hands: { computer: 'hU gU eO e10 gK', player: 'hO gO eK eU' }
		});
		expect(viewFor(state, 'computer').score.total).toBe(64);
		expect(decide(state)).toEqual({ type: 'play', card: card('hU') });
	});

	it('leads an Ass first once the talon is closed', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'hU eU sO',
			leader: 'computer',
			closed: { by: 'computer', opponentHadTrick: true },
			hands: { computer: 'sA g10 eK sU gO', player: 'eA e10 gK gU sK' }
		});
		expect(decide(state)).toEqual({ type: 'play', card: card('sA') });
	});

	it('never closes, even with a strong hand', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hU',
			talon: 'gU gO eU',
			leader: 'computer',
			hands: { computer: 'hA h10 hK hO sA', player: 's10 sK sO gK eK' }
		});
		expect(decide(state)).toEqual({ type: 'play', card: card('hO'), announce: true });
	});
});
