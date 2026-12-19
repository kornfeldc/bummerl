<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import {
		SWEEP_STAGGER_MS,
		type Anchors,
		type FlightParams,
		type Flights
	} from '$lib/practice/motion';
	import type { TableCard } from '$lib/practice/practice-game.svelte';
	import { cardKey, type DeckStyle } from '$lib/schnapsen/cards';
	import type { Seat } from '$lib/schnapsen/rules';
	import TrickSlot from './trick-slot.svelte';

	/**
	 * The current trick: the computer's card above, the player's card below; a dashed slot when
	 * empty. Once the trick is complete, the winning card is marked (`taker`) until the sweep.
	 */
	let {
		table,
		deck,
		trickWinner,
		taker = null,
		slotText,
		caption,
		highlight = false,
		flights,
		anchors
	}: {
		table: TableCard[];
		deck: DeckStyle;
		trickWinner: Seat | null;
		/** Winner of the complete trick on the table, whose card is marked. */
		taker?: Seat | null;
		slotText: string;
		caption: string;
		highlight?: boolean;
		flights: Flights;
		anchors: Anchors;
	} = $props();

	// Local wrappers: directives need plain identifiers.
	const send = (node: Element, params: FlightParams) => flights.send(node, params);
	const receive = (node: Element, params: FlightParams) => flights.receive(node, params);
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const toWinner = () =>
		anchors.rect(trickWinner === 'player' ? 'player-tricks' : 'computer-tricks');
	const fromSeat = (seat: Seat) => () =>
		anchors.rect(seat === 'computer' ? 'computer-hand' : 'player-hand');
</script>

<div class="trick">
	<div class="area" use:mark={'table'}>
		<TrickSlot text={slotText} hidden={table.length > 0} {highlight} />
		{#each table as entry, i (cardKey(entry.card))}
			<div
				class="played {entry.seat}"
				class:taking={entry.seat === taker}
				style:z-index={entry.seat === taker ? 10 : i + 1}
				in:receive={{ key: cardKey(entry.card), from: fromSeat(entry.seat), quick: true }}
				out:send={{ key: cardKey(entry.card), to: toWinner, delay: i * SWEEP_STAGGER_MS }}
			>
				<div class="tilt">
					<PlayingCard {deck} card={entry.card} />
				</div>
			</div>
		{/each}
	</div>
	<p class="caption" aria-hidden="true">{caption || ' '}</p>
</div>

<style>
	.trick {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.area {
		position: relative;
		display: grid;
		place-items: center;
		width: calc(var(--card-w) * 1.5);
		/* Room for the two played cards, which sit offset and tilted. */
		height: calc(var(--card-w) * 1.95);
	}

	.played {
		position: absolute;
		top: 50%;
		left: 50%;
		width: var(--card-w);
		margin: calc(var(--card-w) * -0.8) 0 0 calc(var(--card-w) * -0.5);
	}

	.played.computer {
		translate: calc(var(--card-w) * -0.2) calc(var(--card-w) * -0.13);
	}

	.played.player {
		translate: calc(var(--card-w) * 0.2) calc(var(--card-w) * 0.13);
	}

	.tilt {
		border-radius: 6% / 3.75%;
		box-shadow:
			0 0 0 0 transparent,
			0 1px 1px rgb(0 0 0 / 0.25),
			0 10px 22px rgb(0 0 0 / 0.32);
		transition:
			scale 280ms cubic-bezier(0.3, 1.3, 0.5, 1),
			box-shadow 280ms ease;
	}

	/* The card that takes the trick: lifted a little, with a ring. */
	.taking .tilt {
		scale: 1.07;
		box-shadow:
			0 0 0 3px var(--orange-soft),
			0 1px 1px rgb(0 0 0 / 0.25),
			0 14px 26px rgb(0 0 0 / 0.38);
	}

	.computer .tilt {
		transform: rotate(-6deg);
	}

	.player .tilt {
		transform: rotate(5deg);
	}

	.caption {
		max-width: calc(var(--card-w) * 1.6);
		min-height: 1.3em;
		text-wrap: balance;
		margin: 12px 0 0;
		font-size: 11.5px;
		font-weight: 750;
		letter-spacing: 0.06em;
		text-align: center;
		text-transform: uppercase;
		color: var(--felt-text);
	}

	@media (prefers-reduced-motion: reduce) {
		.tilt {
			transition: none;
		}
	}
</style>
