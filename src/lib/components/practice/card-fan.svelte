<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import { cardKey, type Card, type DeckStyle } from '$lib/schnapsen/cards';

	/** A small decorative fan of real cards (deck previews, the setup header). */
	let {
		deck,
		cards,
		width = 34,
		spread = 9
	}: { deck: DeckStyle; cards: Card[]; width?: number; spread?: number } = $props();
</script>

<span class="fan" style:--w="{width}px" aria-hidden="true">
	{#each cards as card, i (cardKey(card))}
		{@const offset = i - (cards.length - 1) / 2}
		<span
			class="card"
			style:rotate="{offset * spread}deg"
			style:translate="0 {Math.abs(offset) * width * 0.06}px"
		>
			<PlayingCard {deck} {card} />
		</span>
	{/each}
</span>

<style>
	.fan {
		display: inline-flex;
		align-items: flex-end;
		justify-content: center;
		padding: 0 calc(var(--w) * 0.3);
	}

	.card {
		display: block;
		flex: none;
		width: var(--w);
		margin: 0 calc(var(--w) * -0.3);
		border-radius: 6% / 3.75%;
		transform-origin: 50% 100%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.2),
			0 4px 10px rgb(0 0 0 / 0.22);
	}
</style>
