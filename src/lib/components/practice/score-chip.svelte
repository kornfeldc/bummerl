<script lang="ts">
	import type { MatchState } from '$lib/schnapsen/match';

	/** Compact Bummal score for phones: points each side still needs. */
	let { match }: { match: MatchState } = $props();
</script>

{#if match.mode === 'bummerl'}
	<div
		class="chip"
		role="group"
		aria-label="Bummal: du brauchst noch {match.remaining.player}, der Computer noch {match
			.remaining.computer}"
	>
		<span class="tag">Bummal</span>
		<small>Du</small>
		<span class="num">{match.remaining.player}</span>
		<small class="colon">:</small>
		<span class="num">{match.remaining.computer}</span>
		<small>Comp.</small>
	</div>
{:else}
	<div class="chip single">
		<span class="tag">Einzelspiel</span>
		<small>Spiel bis 66</small>
	</div>
{/if}

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		min-height: 40px;
		padding: 4px 15px 4px 5px;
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

	.num {
		font-family: var(--font-serif);
		font-variant-numeric: lining-nums tabular-nums;
		font-size: 23px;
		font-weight: 600;
		line-height: 1;
	}

	small {
		font-size: 11px;
		font-weight: 750;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.colon {
		margin: 0 -2px;
	}
</style>
