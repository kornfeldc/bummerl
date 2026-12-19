<script lang="ts">
	import { Play, Plus } from '@lucide/svelte';
	import type { MatchState } from '$lib/schnapsen/match';
	import TableButton from './table-button.svelte';

	/** The saved match: "Spiel fortsetzen" or "Neues Spiel". */
	let { match, onresume, onnew }: { match: MatchState; onresume: () => void; onnew: () => void } =
		$props();

	const LEVELS = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' } as const;
	const DECKS = { doppeldeutsch: 'Doppeldeutsche Karten', franzoesisch: 'Französische Karten' };
	const gameNumber = $derived(match.games.length + (match.current.result ? 0 : 1));
</script>

<section class="resume" aria-labelledby="resume-title">
	<p class="eyebrow">Laufende Partie</p>
	<h2 id="resume-title">
		{LEVELS[match.level]} · {match.mode === 'bummerl' ? 'Bummal' : 'Einzelspiel'}
	</h2>
	<p class="meta">{DECKS[match.deck]} · Spiel {Math.max(1, gameNumber)}</p>
	{#if match.mode === 'bummerl'}
		<div class="score">
			<span>Du <b>{match.remaining.player}</b></span>
			<span class="colon">:</span>
			<span><b>{match.remaining.computer}</b> Computer</span>
		</div>
	{/if}
	<div class="buttons">
		<TableButton variant="primary" onclick={onresume} class="resume-btn">
			<Play size={17} fill="currentColor" /> Spiel fortsetzen
		</TableButton>
		<TableButton variant="outline" onclick={onnew}>
			<Plus size={18} /> Neues Spiel
		</TableButton>
	</div>
</section>

<style>
	.resume {
		display: flex;
		flex-direction: column;
	}

	.eyebrow {
		margin: 0 0 6px;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}

	h2 {
		margin: 0;
		font-family: var(--font-serif);
		font-size: 26px;
		font-weight: 600;
		line-height: 1.15;
	}

	.meta {
		margin: 4px 0 0;
		font-size: 14px;
		color: var(--muted-ink);
	}

	.score {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin-top: 14px;
		font-size: 13px;
		font-weight: 750;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.score b {
		font-family: var(--font-serif);
		font-size: 30px;
		font-weight: 600;
		color: var(--ink);
	}

	.buttons {
		display: grid;
		gap: 10px;
		margin-top: 20px;
	}

	.buttons :global(.tbtn) {
		width: 100%;
		min-height: 52px;
		font-size: 16px;
	}
</style>
