<script lang="ts">
	import type { MatchState } from '$lib/schnapsen/match';
	import type { SeatView } from '$lib/schnapsen/view';
	import ScoreSheet from './score-sheet.svelte';
	import TrickList from './trick-list.svelte';

	/**
	 * The "Stiche" sheet: your tricks and the computer's first trick at a readable size, then the
	 * score sheet (which the wide layout already shows in its side panel).
	 */
	let { match, view }: { match: MatchState; view: SeatView } = $props();

	const firstTrick = $derived(view.opponentFirstTrick ? [view.opponentFirstTrick] : []);
</script>

<div class="overview">
	<section>
		<h3><span>Deine Stiche</span><span>{view.tricks.length}</span></h3>
		<TrickList tricks={view.tricks} deck={match.deck} empty="Noch kein Stich." />
	</section>

	<section>
		<h3><span>1. Stich Computer</span></h3>
		<TrickList tricks={firstTrick} deck={match.deck} empty="Der Computer hat noch keinen Stich." />
	</section>

	<section class="score">
		<ScoreSheet {match} flat />
	</section>
</div>

<style>
	.overview {
		display: flex;
		flex-direction: column;
		gap: 22px;
	}

	h3 {
		display: flex;
		justify-content: space-between;
		margin: 0 0 10px;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	/* Same condition as the table's side panel, which shows the score sheet already. */
	@media (min-width: 860px) and (min-height: 560px) and (min-aspect-ratio: 5/4) {
		.score {
			display: none;
		}
	}
</style>
