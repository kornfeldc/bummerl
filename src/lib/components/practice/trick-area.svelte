<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import type { Anchors, FlightParams, Flights } from '$lib/practice/motion';
	import type { TableCard } from '$lib/practice/practice-game.svelte';
	import { cardKey, type DeckStyle } from '$lib/schnapsen/cards';
	import type { Seat } from '$lib/schnapsen/rules';

	/** The current trick: the computer's card above, the player's card below; a dashed slot when empty. */
	let {
		table,
		deck,
		trickWinner,
		slotText,
		caption,
		highlight = false,
		flights,
		anchors
	}: {
		table: TableCard[];
		deck: DeckStyle;
		trickWinner: Seat | null;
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
		<div
			class="slot"
			class:hidden={table.length > 0}
			class:highlight
			aria-hidden={table.length > 0}
		>
			<span>{slotText}</span>
		</div>
		{#each table as entry, i (cardKey(entry.card))}
			<div
				class="played {entry.seat}"
				style:z-index={i + 1}
				in:receive={{ key: cardKey(entry.card), from: fromSeat(entry.seat) }}
				out:send={{ key: cardKey(entry.card), to: toWinner }}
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

	.slot {
		display: grid;
		place-items: center;
		width: var(--card-w);
		aspect-ratio: 5 / 8;
		padding: 6px;
		border-radius: 10px;
		border: 1.5px dashed rgb(229 139 88 / 0.75);
		background: rgb(229 139 88 / 0.07);
		color: var(--orange-soft);
		font-size: 12px;
		font-weight: 750;
		line-height: 1.2;
		text-align: center;
		transition: opacity 160ms ease;
	}

	.slot.highlight {
		border-color: var(--orange-soft);
		background: rgb(229 139 88 / 0.14);
		animation: breathe 1.8s ease-in-out infinite;
	}

	.slot.hidden {
		opacity: 0;
		animation: none;
	}

	@keyframes breathe {
		50% {
			background: rgb(229 139 88 / 0.2);
		}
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
			0 1px 1px rgb(0 0 0 / 0.25),
			0 10px 22px rgb(0 0 0 / 0.32);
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
		.slot {
			transition: none;
		}

		.slot.highlight {
			animation: none;
		}
	}
</style>
