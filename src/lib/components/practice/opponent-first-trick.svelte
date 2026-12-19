<script lang="ts">
	import type { DeckStyle } from '$lib/schnapsen/cards';
	import type { Trick } from '$lib/schnapsen/game';
	import TrickList from './trick-list.svelte';

	/** Resi's (the computer's) first trick on its own, large, with the rule that allows looking at it. */
	let { trick, deck }: { trick: Trick | null; deck: DeckStyle } = $props();
</script>

<div class="first">
	<TrickList
		tricks={trick ? [{ cards: [trick.lead, trick.follow] }] : []}
		{deck}
		empty="Resi hat noch keinen Stich."
	/>
</div>
<p class="rule">Den ersten Stich des Gegners darfst du jederzeit ansehen.</p>

<style>
	.first {
		width: min(100%, clamp(260px, 45dvh, 480px));
		margin: 0 auto;
	}

	/* One trick: a single cell filling the width. */
	.first :global(.list) {
		grid-template-columns: 1fr;
	}

	.rule {
		margin: 14px 0 0;
		text-align: center;
		font-size: 13.5px;
		color: var(--muted-ink);
	}
</style>
