<script module lang="ts">
	import type { Card } from '$lib/schnapsen/cards';

	export interface TrickCards {
		cards: readonly Card[];
		/** A short note under the trick, e.g. who won it. */
		label?: string;
	}
</script>

<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import { cardKey, type DeckStyle } from '$lib/schnapsen/cards';

	/**
	 * Won tricks as overlapping cards (two in Schnapsen, three in Dreierschnapsen), sized to fill
	 * their grid cell so the cards stay readable.
	 */
	let {
		tricks,
		deck,
		empty = 'Noch kein Stich.'
	}: { tricks: readonly TrickCards[]; deck: DeckStyle; empty?: string } = $props();
</script>

{#if tricks.length === 0}
	<p class="empty">{empty}</p>
{:else}
	<ol class="list" class:three={tricks.some((trick) => trick.cards.length > 2)}>
		{#each tricks as trick (cardKey(trick.cards[0]))}
			<li class="trick">
				<span class="cards" style:--count={trick.cards.length}>
					{#each trick.cards as card (cardKey(card))}
						<span class="card"><PlayingCard {deck} {card} /></span>
					{/each}
				</span>
				{#if trick.label}<span class="label">{trick.label}</span>{/if}
			</li>
		{/each}
	</ol>
{/if}

<style>
	.list {
		display: grid;
		/* Cells grow with the screen, so on a large display the cards come close to table size. */
		grid-template-columns: repeat(auto-fill, minmax(min(100%, max(150px, min(22dvh, 30vw))), 1fr));
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.list.three {
		grid-template-columns: repeat(auto-fill, minmax(min(100%, max(190px, min(28dvh, 38vw))), 1fr));
	}

	.trick {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 8px;
		border-radius: 14px;
		background: var(--paper-sunk);
		box-shadow: inset 0 0 0 1px var(--line);
	}

	/* The cards overlap by a quarter and fill the cell: 1 + 0.75 per further card, in card widths. */
	.cards {
		container-type: inline-size;
		display: flex;
		--step: calc(100cqi / (1 + (var(--count) - 1) * 0.75));
	}

	.card {
		display: block;
		flex: none;
		width: var(--step);
		border-radius: 6% / 3.75%;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.22);
	}

	.card + .card {
		margin-left: calc(var(--step) * -0.25);
	}

	.card :global(svg) {
		pointer-events: none;
	}

	.label {
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.empty {
		margin: 0;
		font-size: 14px;
		color: var(--muted-ink);
	}
</style>
