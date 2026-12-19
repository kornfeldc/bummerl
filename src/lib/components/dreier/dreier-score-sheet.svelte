<script lang="ts">
	import { SEATS, SEAT_NAMES, type MatchState } from '$lib/dreier';
	import { bummalMark, dreierLedger, lastDreierGameNote } from '$lib/practice/dreier-ledger';

	/**
	 * The paper score sheet: Du / Franz / Resi counting down from 24, earlier values struck through,
	 * and the Bummal marks once the Partie is over.
	 */
	let { match, flat = false }: { match: MatchState; flat?: boolean } = $props();

	const ledger = $derived(dreierLedger(match.games));
	const note = $derived(lastDreierGameNote(match.games));
</script>

<section class="paper" class:flat aria-label="Spielstand">
	{#if match.mode === 'bummerl'}
		<h3><span>Bummal</span><span class="sub">von 24 bis 0</span></h3>
		<div class="ledger">
			{#each SEATS as seat (seat)}
				{@const values = ledger[seat]}
				{@const mark = bummalMark(match, seat)}
				<div class="column">
					<div class="head">{SEAT_NAMES[seat]}</div>
					<div class="values">
						{#each values as value, i (i)}
							{#if i < values.length - 1}<s aria-hidden="true">{value}</s>{:else}<b>{value}</b>{/if}
						{/each}
					</div>
					<div class="marks" aria-label={mark ? `${mark.name}` : undefined}>
						{#if mark}<span class="dots" aria-hidden="true">{mark.dots}</span>{/if}
					</div>
				</div>
			{/each}
		</div>
		{#if note}<p class="note">{note}</p>{/if}
	{:else}
		<h3><span>Einzelspiel</span></h3>
		<p class="single">Ein Spiel entscheidet: Wer es gewinnt, gewinnt die Partie.</p>
	{/if}
</section>

<style>
	.paper {
		padding: 14px 16px;
		border-radius: 18px;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 18px 40px rgb(0 0 0 / 0.26);
	}

	h3 {
		display: flex;
		justify-content: space-between;
		gap: 10px;
		margin: 0;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}

	.sub {
		color: var(--muted-ink);
		letter-spacing: 0.08em;
	}

	.ledger {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		margin-top: 10px;
		border-top: 1px solid var(--line);
	}

	.column + .column {
		border-left: 1px solid var(--line);
	}

	.head {
		padding: 6px 0 4px;
		border-bottom: 1px solid var(--line);
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-align: center;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.values {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 4px 0 2px;
		font-family: var(--font-serif);
		font-variant-numeric: lining-nums tabular-nums;
		font-size: 23px;
		line-height: 1.32;
	}

	s {
		color: var(--struck);
		text-decoration-thickness: 1.5px;
	}

	b {
		font-weight: 600;
	}

	.marks {
		min-height: 18px;
		text-align: center;
	}

	.dots {
		font-size: 18px;
		font-weight: 800;
		letter-spacing: 0.1em;
		line-height: 1;
		color: var(--accent-ink);
	}

	.note,
	.single {
		margin: 8px 0 0;
		font-size: 12.5px;
		line-height: 1.4;
		color: var(--muted-ink);
	}

	.flat {
		box-shadow: inset 0 0 0 1px var(--line);
	}
</style>
