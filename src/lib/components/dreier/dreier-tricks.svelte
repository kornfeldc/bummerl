<script lang="ts">
	import TrickList, { type TrickCards } from '$lib/components/practice/trick-list.svelte';
	import { SEAT_NAMES, type MatchState, type SeatView, type Trick } from '$lib/dreier';
	import DreierScoreSheet from './dreier-score-sheet.svelte';

	/**
	 * The "Stiche" sheet: your side's tricks (with your partner's when you defend) and the other
	 * side's first trick, which everyone may look at; then the score sheet where no side panel
	 * shows it.
	 */
	let { match, view }: { match: MatchState; view: SeatView } = $props();

	const defending = $derived(view.side === 'defenders');
	const ownTitle = $derived(
		defending && view.partner ? `Stiche von dir und ${SEAT_NAMES[view.partner]}` : 'Deine Stiche'
	);
	const other = $derived.by(() => {
		if (view.declarer === null) return null;
		if (view.side === 'declarer') {
			const defenders = (['franz', 'resi'] as const).map((seat) => SEAT_NAMES[seat]).join(' und ');
			return { title: `1. Stich ${defenders}`, trick: view.firstTricks.defenders };
		}
		return {
			title: `1. Stich ${SEAT_NAMES[view.declarer]}`,
			trick: view.firstTricks.declarer
		};
	});

	const asCards = (trick: Trick, label?: string): TrickCards => ({
		cards: trick.cards.map((played) => played.card),
		label
	});
	const own = $derived(
		view.sideTricks.map((trick) =>
			asCards(
				trick,
				`${trick.index + 1}. Stich${defending ? ` · ${SEAT_NAMES[trick.winner]}` : ''}`
			)
		)
	);
	const otherTricks = $derived(
		other?.trick ? [asCards(other.trick, `${SEAT_NAMES[other.trick.winner]}`)] : []
	);
</script>

<div class="overview">
	<section>
		<h3><span>{ownTitle}</span><span>{view.sideTricks.length}</span></h3>
		<TrickList tricks={own} deck={match.deck} empty="Noch kein Stich." />
	</section>

	{#if other}
		<section>
			<h3><span>{other.title}</span></h3>
			<TrickList tricks={otherTricks} deck={match.deck} empty="Noch kein Stich." />
			<p class="rule">Den ersten Stich jeder Seite dürfen alle jederzeit ansehen.</p>
		</section>
	{/if}

	<section class="score">
		<DreierScoreSheet {match} flat />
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
		gap: 10px;
		margin: 0 0 10px;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.rule {
		margin: 10px 0 0;
		font-size: 13px;
		color: var(--muted-ink);
	}

	/* Same condition as the table's side panel, which shows the score sheet already. */
	@media (min-width: 860px) and (min-height: 760px) and (min-aspect-ratio: 5/4) {
		.score {
			display: none;
		}
	}
</style>
