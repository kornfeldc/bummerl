<script lang="ts">
	import { SEATS, SEAT_NAMES, type MatchState } from '$lib/dreier';

	/** Compact Bummal score for phones: the points each player still has, from 24. */
	let { match }: { match: MatchState } = $props();

	const label = $derived(
		`Bummal: ${SEATS.map((seat) => `${SEAT_NAMES[seat]} ${match.remaining[seat]}`).join(', ')}`
	);
</script>

{#if match.mode === 'bummerl'}
	<div class="chip" role="group" aria-label={label}>
		<span class="tag">Bummal</span>
		{#each SEATS as seat, i (seat)}
			{#if i > 0}<small class="dot" aria-hidden="true">·</small>{/if}
			<span class="entry" aria-hidden="true">
				<small>{SEAT_NAMES[seat]}</small>
				<span class="num">{match.remaining[seat]}</span>
			</span>
		{/each}
	</div>
{:else}
	<div class="chip single">
		<span class="tag">Einzelspiel</span>
		<small>Ein Spiel</small>
	</div>
{/if}

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		min-height: 40px;
		padding: 4px 14px 4px 5px;
		border-radius: 999px;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.22);
		white-space: nowrap;
	}

	.tag {
		padding: 7px 10px;
		border-radius: 999px;
		background: var(--orange);
		color: var(--on-orange);
		font-size: 10px;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.entry {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
	}

	.num {
		font-family: var(--font-serif);
		font-variant-numeric: lining-nums tabular-nums;
		font-size: 21px;
		font-weight: 600;
		line-height: 1;
	}

	small {
		font-size: 10.5px;
		font-weight: 750;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.dot {
		margin: 0 -2px;
	}
</style>
