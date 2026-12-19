<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import type { SeatView } from '$lib/dreier';
	import type { Anchors, FlightParams, Flights } from '$lib/practice/motion';
	import { cardKey, cardName, type Card, type DeckStyle } from '$lib/schnapsen/cards';

	/**
	 * Left of the trick: the undealt stack during the trump choice, then the two face-down talon
	 * cards, or the declarer's two face-down discards lying crosswise. A turned-up trump card lies
	 * face up on the stack until it is dealt to Vorhand.
	 */
	let {
		view,
		deck,
		turnUpCard,
		flights,
		anchors
	}: {
		view: SeatView;
		deck: DeckStyle;
		turnUpCard: Card | null;
		flights: Flights;
		anchors: Anchors;
	} = $props();

	// Local wrappers: directives need plain identifiers.
	const send = (node: Element, params: FlightParams) => flights.send(node, params);
	const receive = (node: Element, params: FlightParams) => flights.receive(node, params);
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const stockLayers = $derived(Math.min(3, Math.ceil(view.stockCount / 4)));
	const talon = $derived(Array.from({ length: view.talonCount }, (_, i) => i));
	const discards = $derived(
		Array.from({ length: view.discardCount }, (_, i) => ({
			i,
			key: view.discards?.[i] ? cardKey(view.discards[i]) : `discard-${i}`
		}))
	);
	const declarerHand = $derived(view.declarer ? `${view.declarer}-hand` : 'talon');
	const vorhandHand = $derived(`${view.roles.vorhand}-hand`);

	const caption = $derived.by(() => {
		if (view.stockCount > 0) return 'Stapel';
		if (view.discardCount > 0) return 'Weggelegt';
		if (view.talonCount > 0 && (view.phase === 'play' || view.phase === 'done')) {
			return 'Talon zählt nicht';
		}
		return 'Talon';
	});
	const label = $derived.by(() => {
		if (view.stockCount > 0) return `Stapel mit ${view.stockCount} Karten.`;
		if (view.discardCount > 0) return 'Zwei weggelegte Karten, sie zählen für niemanden.';
		if (view.talonCount > 0) return 'Talon mit zwei verdeckten Karten.';
		return 'Der Talon ist aufgenommen.';
	});
</script>

<div class="talon">
	<div class="stock">
		<span class="sr-only">{label}</span>
		<span
			class="spot"
			class:empty={view.stockCount + view.talonCount + view.discardCount === 0}
			use:mark={'talon'}
			aria-hidden="true"
		></span>

		{#if view.stockCount > 0}
			<div class="pile" aria-hidden="true">
				{#each Array.from({ length: stockLayers }, (_, i) => i) as i (i)}
					<div class="layer" style:--depth={stockLayers - 1 - i}>
						<PlayingCard {deck} faceDown />
					</div>
				{/each}
				{#if !turnUpCard}<span class="count">{view.stockCount}</span>{/if}
			</div>
		{/if}

		{#each talon as i (i)}
			<div
				class="talon-card t{i}"
				aria-hidden="true"
				in:receive={{ key: `talon-${i}`, from: anchors.source('talon') }}
				out:send={{ key: `talon-${i}`, to: anchors.source(declarerHand) }}
			>
				<PlayingCard {deck} faceDown />
			</div>
		{/each}

		{#each discards as discard (discard.key)}
			<div
				class="discard d{discard.i}"
				aria-hidden="true"
				in:receive={{ key: discard.key, from: anchors.source(declarerHand) }}
			>
				<div class="cross"><PlayingCard {deck} faceDown /></div>
			</div>
		{/each}

		{#if turnUpCard}
			{#key cardKey(turnUpCard)}
				<div
					class="turned"
					in:receive={{ key: `up-${cardKey(turnUpCard)}`, from: anchors.source('talon') }}
					out:send={{ key: cardKey(turnUpCard), to: anchors.source(vorhandHand) }}
				>
					<span class="sr-only">Aufgeschlagen: {cardName(deck, turnUpCard)}</span>
					<div class="up"><PlayingCard {deck} card={turnUpCard} /></div>
				</div>
			{/key}
		{/if}
	</div>
	<p class="caption" aria-hidden="true">{caption}</p>
</div>

<style>
	.talon {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	/* As tall as the trick triangle next to it, so both captions share a line. */
	.stock {
		position: relative;
		width: calc(var(--card-w) * 1.6);
		height: calc(var(--card-w) * 1.6);
		margin-block: calc(var(--card-w) * 0.425);
	}

	.spot {
		position: absolute;
		top: 0;
		left: calc(var(--card-w) * 0.3);
		width: var(--card-w);
		aspect-ratio: 5 / 8;
		border-radius: 10px;
		pointer-events: none;
	}

	.spot.empty {
		border: 1.5px dashed rgb(255 255 255 / 0.22);
	}

	.pile,
	.talon-card {
		position: absolute;
		top: 0;
		left: calc(var(--card-w) * 0.3);
		width: var(--card-w);
		aspect-ratio: 5 / 8;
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

	.talon-card {
		border-radius: 6% / 3.75%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.25),
			0 8px 18px rgb(0 0 0 / 0.26);
	}

	.talon-card.t0 {
		rotate: -5deg;
		translate: calc(var(--card-w) * -0.1) 0;
	}

	.talon-card.t1 {
		rotate: 4deg;
		translate: calc(var(--card-w) * 0.1) calc(var(--card-w) * 0.03);
	}

	/* The discards lie crosswise, so they are not mistaken for the talon. */
	.discard {
		position: absolute;
		top: calc(var(--card-w) * 0.3);
		left: calc(var(--card-w) * 0.3);
		width: var(--card-w);
	}

	.discard.d1 {
		translate: calc(var(--card-w) * 0.05) calc(var(--card-w) * 0.18);
	}

	.cross {
		border-radius: 6% / 3.75%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.25),
			0 6px 14px rgb(0 0 0 / 0.26);
		transform: rotate(84deg);
	}

	.discard.d1 .cross {
		transform: rotate(97deg);
	}

	.turned {
		position: absolute;
		top: calc(var(--card-w) * 0.3);
		left: calc(var(--card-w) * 0.3);
		z-index: 3;
		width: var(--card-w);
	}

	.up {
		border-radius: 6% / 3.75%;
		box-shadow: 0 10px 24px rgb(0 0 0 / 0.38);
		transform: rotate(90deg);
	}

	.count {
		position: absolute;
		right: -12px;
		bottom: -12px;
		z-index: 3;
		display: grid;
		place-items: center;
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

	.caption {
		max-width: calc(var(--card-w) * 1.6);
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
</style>
