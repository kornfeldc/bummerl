<script lang="ts">
	import { bummerlLedger, lastGameNote } from '$lib/practice/ledger';
	import type { MatchState } from '$lib/schnapsen/match';

	/** The paper score sheet: Du / Computer counting down from 7, earlier values struck through. */
	let { match, flat = false }: { match: MatchState; flat?: boolean } = $props();

	const ledger = $derived(bummerlLedger(match.games));
	const note = $derived(lastGameNote(match.games));
	const columns = $derived([
		{ label: 'Du', values: ledger.player },
		{ label: 'Computer', values: ledger.computer }
	]);
</script>

<section class="paper" class:flat aria-label="Spielstand">
	{#if match.mode === 'bummerl'}
		<h3><span>Bummal</span><span class="sub">bis 0</span></h3>
		<div class="ledger">
			{#each columns as column (column.label)}
				<div class="column">
					<div class="head">{column.label}</div>
					<div class="values">
						{#each column.values as value, i (i)}
							{#if i < column.values.length - 1}<s aria-hidden="true">{value}</s>{:else}<b
									>{value}</b
								>{/if}
						{/each}
					</div>
				</div>
			{/each}
		</div>
		{#if note}<p class="note">{note}</p>{/if}
	{:else}
		<h3><span>Einzelspiel</span></h3>
		<p class="single">Ein Spiel: Wer zuerst 66 Augen hat, gewinnt.</p>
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
		grid-template-columns: 1fr 1fr;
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
		font-variant-numeric: lining-nums tabular-nums;
		flex-direction: column;
		align-items: center;
		padding: 4px 0 2px;
		font-family: var(--font-serif);
		font-size: 24px;
		line-height: 1.32;
	}

	s {
		color: var(--struck);
		text-decoration-thickness: 1.5px;
	}

	b {
		font-weight: 600;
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
