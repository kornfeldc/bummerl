<script lang="ts">
	import { Lock } from '@lucide/svelte';
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import { cardsLeft } from '$lib/practice/actions';
	import type { Anchors, FlightParams, Flights } from '$lib/practice/motion';
	import { cardKey, cardName, suitName, type DeckStyle } from '$lib/schnapsen/cards';
	import type { SeatView } from '$lib/schnapsen/view';
	import SuitIcon from './suit-icon.svelte';

	/** The talon with the face-up trump card crosswise under it, the cards-left count or "zu". */
	let {
		view,
		deck,
		dealing,
		flights,
		anchors
	}: {
		view: SeatView;
		deck: DeckStyle;
		dealing: boolean;
		flights: Flights;
		anchors: Anchors;
	} = $props();

	// Local wrappers: directives need plain identifiers.
	const send = (node: Element, params: FlightParams) => flights.send(node, params);
	const receive = (node: Element, params: FlightParams) => flights.receive(node, params);
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const left = $derived(cardsLeft(view));
	const layers = $derived(Math.min(3, Math.ceil(view.talonCount / 3)));
	const trumpName = $derived(suitName(deck, view.trump));
	const label = $derived(
		left === 0
			? `Talon aufgebraucht. Atout ist ${trumpName}.`
			: `Talon ${view.talonClosed ? 'zugedreht' : `mit ${left} Karten`}. Atout ${view.trumpCard ? cardName(deck, view.trumpCard) : trumpName}.`
	);
	// The trump card goes to the computer when it draws or exchanges it; at a new deal it just fades.
	const leaveTo = () => (dealing ? null : anchors.rect('computer-hand'));
	const arriveFrom = () => anchors.rect(dealing ? 'talon' : 'computer-hand');
</script>

<div class="talon">
	<div class="stock" class:empty={left === 0}>
		<span class="sr-only">{label}</span>
		<span class="spot" use:mark={'talon'} aria-hidden="true"></span>
		{#if view.trumpCard}
			{#key cardKey(view.trumpCard)}
				<div
					class="trump"
					aria-hidden="true"
					in:receive={{ key: cardKey(view.trumpCard), from: arriveFrom }}
					out:send={{ key: cardKey(view.trumpCard), to: leaveTo }}
				>
					<div class="turned"><PlayingCard {deck} card={view.trumpCard} /></div>
				</div>
			{/key}
		{/if}
		{#if view.talonCount > 0}
			<div class="pile" class:closed={view.talonClosed} aria-hidden="true">
				{#each Array.from({ length: layers }, (_, i) => i) as i (i)}
					<div class="layer" style:--depth={layers - 1 - i}>
						<PlayingCard {deck} faceDown />
					</div>
				{/each}
			</div>
		{/if}
		{#if left === 0}
			<div class="disc" aria-hidden="true">
				<SuitIcon suit={view.trump} {deck} size={44} />
			</div>
		{:else if !dealing}
			<span class="count" class:closed={view.talonClosed} aria-hidden="true">
				{#if view.talonClosed}<Lock size={12} strokeWidth={2.6} /> zu{:else}{left}{/if}
			</span>
		{/if}
	</div>
	<p class="caption" aria-hidden="true">
		<SuitIcon suit={view.trump} {deck} size={15} />
		Atout {trumpName}
	</p>
</div>

<style>
	.talon {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.stock {
		position: relative;
		width: calc(var(--card-w) * 1.95);
		height: calc(var(--card-w) * 1.6);
		/* As tall as the trick area next to it, so both captions share a line. */
		margin-block: calc(var(--card-w) * 0.175);
	}

	.stock.empty {
		width: calc(var(--card-w) * 1.2);
		display: grid;
		place-items: center;
	}

	.spot {
		position: absolute;
		top: 0;
		right: 0;
		width: var(--card-w);
		aspect-ratio: 5 / 8;
		pointer-events: none;
	}

	.empty .spot {
		display: none;
	}

	.trump {
		position: absolute;
		top: 0;
		left: calc(var(--card-w) * 0.3);
		width: var(--card-w);
	}

	.turned {
		transform: rotate(90deg);
		border-radius: 6% / 3.75%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.25),
			0 6px 14px rgb(0 0 0 / 0.28);
	}

	.pile {
		position: absolute;
		top: 0;
		right: 0;
		width: var(--card-w);
		aspect-ratio: 5 / 8;
		transition: transform 260ms ease;
	}

	.pile.closed {
		transform: rotate(-4deg);
	}

	.layer {
		position: absolute;
		inset: 0;
		border-radius: 6% / 3.75%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.25),
			0 8px 18px rgb(0 0 0 / 0.26);
		transform: translate(calc(var(--depth) * 2.5px), calc(var(--depth) * -2.5px));
	}

	.count {
		position: absolute;
		right: -12px;
		bottom: -12px;
		z-index: 3;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 3px;
		min-width: 32px;
		height: 32px;
		padding: 0 9px;
		border-radius: 999px;
		background: var(--paper);
		color: var(--ink);
		font-size: 14px;
		font-weight: 800;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.3);
	}

	.count.closed {
		background: var(--orange);
		color: var(--on-orange);
		font-size: 13px;
	}

	.disc {
		display: grid;
		place-items: center;
		width: calc(var(--card-w) * 0.95);
		aspect-ratio: 1;
		border-radius: 999px;
		background: var(--paper);
		box-shadow:
			inset 0 0 0 4px var(--paper),
			inset 0 0 0 5.5px var(--line),
			0 10px 24px rgb(0 0 0 / 0.28);
	}

	.caption {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin: 12px 0 0;
		font-size: 11.5px;
		font-weight: 750;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--felt-text);
	}

	@media (prefers-reduced-motion: reduce) {
		.pile {
			transition: none;
		}
	}
</style>
