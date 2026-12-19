<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import TrickSlot from '$lib/components/practice/trick-slot.svelte';
	import { SEAT_NAMES, type Seat } from '$lib/dreier';
	import type { DreierTableCard, Reveal } from '$lib/practice/dreier-game.svelte';
	import {
		SWEEP_STAGGER_MS,
		type Anchors,
		type FlightParams,
		type Flights
	} from '$lib/practice/motion';
	import { cardKey, type DeckStyle } from '$lib/schnapsen/cards';

	/**
	 * The current trick as a triangle: Franz's card top left, Resi's top right, yours at the bottom.
	 * A dashed slot shows where the next card goes (centred while the trick is empty). Once the
	 * trick is complete, the winning card is marked (`taker`) until the cards fly, one after another,
	 * to the winner. An instant win shows the declarer's whole hand here instead.
	 */
	let {
		table,
		deck,
		trickWinner,
		taker = null,
		slotText,
		slotAtPlayer = false,
		caption,
		highlight = false,
		reveal,
		flights,
		anchors
	}: {
		table: DreierTableCard[];
		deck: DeckStyle;
		trickWinner: Seat | null;
		/** Winner of the complete trick on the table, whose card is marked. */
		taker?: Seat | null;
		slotText: string;
		/** Show the slot at your place (the trick has cards and it is your turn). */
		slotAtPlayer?: boolean;
		caption: string;
		highlight?: boolean;
		reveal: Reveal | null;
		flights: Flights;
		anchors: Anchors;
	} = $props();

	// Local wrappers: directives need plain identifiers.
	const send = (node: Element, params: FlightParams) => flights.send(node, params);
	const receive = (node: Element, params: FlightParams) => flights.receive(node, params);
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const toWinner = () => anchors.rect(trickWinner ? `${trickWinner}-tricks` : 'table');
	const fromSeat = (seat: Seat) => () => anchors.rect(`${seat}-hand`);
	const showSlot = $derived(slotText !== '' && (table.length === 0 || slotAtPlayer) && !reveal);
</script>

<div class="trick">
	<div class="area" use:mark={'table'}>
		{#if reveal}
			<div class="reveal" aria-label="{SEAT_NAMES[reveal.seat]} zeigt die Karten">
				{#each reveal.hand as card, i (cardKey(card))}
					<div class="shown" style:--i={i} style:--n={reveal.hand.length}>
						<PlayingCard {deck} {card} />
					</div>
				{/each}
			</div>
		{:else}
			<div class="slot-pos" class:at-player={table.length > 0}>
				<TrickSlot text={slotText} hidden={!showSlot} {highlight} />
			</div>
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
		{/if}
	</div>
	<p class="caption" aria-hidden="true">{caption || ' '}</p>
</div>

<style>
	.trick {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	/*
	 * Two cards side by side at the top (Franz, Resi) and yours below between them, half a card
	 * lower: 2.3 card widths wide, 2.45 high (a card is 1.6 card widths high).
	 */
	.area {
		position: relative;
		width: calc(var(--card-w) * 2.3);
		height: calc(var(--card-w) * 2.45);
	}

	.slot-pos {
		position: absolute;
		top: calc(var(--card-w) * 0.425);
		left: calc(var(--card-w) * 0.65);
		transition: top 260ms ease;
	}

	/* Your place lies under the lower edge of the top cards, so its hint sits low in the slot. */
	.slot-pos.at-player {
		top: calc(var(--card-w) * 0.85);
	}

	.slot-pos.at-player :global(.slot) {
		place-items: end center;
		padding-bottom: calc(var(--card-w) * 0.18);
	}

	.played {
		position: absolute;
		width: var(--card-w);
	}

	.played.franz {
		top: 0;
		left: 0;
	}

	.played.resi {
		top: 0;
		left: calc(var(--card-w) * 1.3);
	}

	.played.player {
		top: calc(var(--card-w) * 0.85);
		left: calc(var(--card-w) * 0.65);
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

	.franz .tilt {
		transform: rotate(-7deg);
	}

	.resi .tilt {
		transform: rotate(6deg);
	}

	.player .tilt {
		transform: rotate(2deg);
	}

	/* An instant win: the six cards side by side, overlapping, across the area. */
	.reveal {
		position: absolute;
		inset: calc(var(--card-w) * 0.425) auto auto 50%;
		display: flex;
		translate: -50% 0;
	}

	.shown {
		flex: none;
		width: var(--card-w);
		margin-left: calc(var(--card-w) * -0.55);
		border-radius: 6% / 3.75%;
		box-shadow: 0 6px 16px rgb(0 0 0 / 0.32);
		animation: deal 440ms cubic-bezier(0.2, 0.9, 0.3, 1) both;
		animation-delay: calc(var(--i) * 130ms);
	}

	.shown:first-child {
		margin-left: 0;
	}

	@keyframes deal {
		from {
			opacity: 0;
			transform: translateY(18px) scale(0.9);
		}
	}

	.caption {
		max-width: calc(var(--card-w) * 2.3);
		min-height: 1.3em;
		margin: 12px 0 0;
		font-size: 11.5px;
		font-weight: 750;
		letter-spacing: 0.06em;
		line-height: 1.3;
		text-align: center;
		text-transform: uppercase;
		text-wrap: balance;
		color: var(--felt-text);
	}

	@media (prefers-reduced-motion: reduce) {
		.shown {
			animation: none;
		}

		.slot-pos,
		.tilt {
			transition: none;
		}
	}
</style>
