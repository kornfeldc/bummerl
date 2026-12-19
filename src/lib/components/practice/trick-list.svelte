<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import { cardKey, type DeckStyle } from '$lib/schnapsen/cards';
	import type { Trick } from '$lib/schnapsen/game';

	/** Won tricks as card pairs, sized to fill their grid cell so the cards stay readable. */
	let {
		tricks,
		deck,
		empty = 'Noch kein Stich.'
	}: { tricks: Trick[]; deck: DeckStyle; empty?: string } = $props();
</script>

{#if tricks.length === 0}
	<p class="empty">{empty}</p>
{:else}
	<ol class="list">
		{#each tricks as trick (cardKey(trick.lead))}
			<li class="trick">
				<span class="card"><PlayingCard {deck} card={trick.lead} /></span>
				<span class="card"><PlayingCard {deck} card={trick.follow} /></span>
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

	/* Two cards overlapping by a quarter fill the cell: 1.75 card widths. */
	.trick {
		container-type: inline-size;
		display: flex;
		padding: 8px;
		border-radius: 14px;
		background: var(--paper-sunk);
		box-shadow: inset 0 0 0 1px var(--line);
	}

	.card {
		display: block;
		flex: none;
		width: calc(100cqi / 1.75);
		border-radius: 6% / 3.75%;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.22);
	}

	.card + .card {
		margin-left: calc(100cqi / 1.75 * -0.25);
	}

	.card :global(svg) {
		pointer-events: none;
	}

	.empty {
		margin: 0;
		font-size: 14px;
		color: var(--muted-ink);
	}
</style>
