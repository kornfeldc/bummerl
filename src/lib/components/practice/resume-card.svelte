<script lang="ts">
	import { Play, Plus } from '@lucide/svelte';
	import type { GameType, SavedDreierGame, SavedGame } from '$lib/practice/storage';
	import TableButton from './table-button.svelte';

	/** The saved Partien, one per game type: "Spiel fortsetzen" for each, or "Neues Spiel". */
	let {
		schnapsen,
		dreier,
		onresume,
		onnew
	}: {
		schnapsen: SavedGame | null;
		dreier: SavedDreierGame | null;
		onresume: (game: GameType) => void;
		onnew: () => void;
	} = $props();

	const LEVELS = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' } as const;
	const DECKS = { doppeldeutsch: 'Doppeldeutsche Karten', franzoesisch: 'Französische Karten' };

	interface Entry {
		type: GameType;
		game: string;
		title: string;
		meta: string;
		score: { name: string; value: number }[] | null;
	}

	const gameNumber = (games: number, done: boolean) => Math.max(1, games + (done ? 0 : 1));

	const entries = $derived.by(() => {
		const list: Entry[] = [];
		if (schnapsen) {
			const match = schnapsen.match;
			list.push({
				type: 'schnapsen',
				game: 'Schnapsen gegen Resi',
				title: `${LEVELS[match.level]} · ${match.mode === 'bummerl' ? 'Bummal' : 'Einzelspiel'}`,
				meta: `${DECKS[match.deck]} · Spiel ${gameNumber(match.games.length, match.current.result !== null)}`,
				score:
					match.mode === 'bummerl'
						? [
								{ name: 'Du', value: match.remaining.player },
								{ name: 'Resi', value: match.remaining.computer }
							]
						: null
			});
		}
		if (dreier) {
			const match = dreier.match;
			list.push({
				type: 'dreier',
				game: 'Dreierschnapsen gegen Franz und Resi',
				title: `${LEVELS[match.level]} · ${match.mode === 'bummerl' ? 'Bummal' : 'Einzelspiel'}`,
				meta: `${DECKS[match.deck]} · Spiel ${gameNumber(match.games.length, match.current.result !== null)}`,
				score:
					match.mode === 'bummerl'
						? [
								{ name: 'Du', value: match.remaining.player },
								{ name: 'Franz', value: match.remaining.franz },
								{ name: 'Resi', value: match.remaining.resi }
							]
						: null
			});
		}
		return list;
	});
</script>

<section class="resume" aria-label={entries.length > 1 ? 'Laufende Partien' : 'Laufende Partie'}>
	<p class="eyebrow">{entries.length > 1 ? 'Laufende Partien' : 'Laufende Partie'}</p>
	{#each entries as entry (entry.type)}
		<article class="entry" class:listed={entries.length > 1}>
			<p class="game">{entry.game}</p>
			<h2>{entry.title}</h2>
			<p class="meta">{entry.meta}</p>
			{#if entry.score}
				<div class="score" class:three={entry.score.length > 2}>
					{#each entry.score as side, i (side.name)}
						{#if i > 0}<span class="sep" aria-hidden="true"
								>{entry.score.length > 2 ? '·' : ':'}</span
							>{/if}
						<span>{side.name} <b>{side.value}</b></span>
					{/each}
				</div>
			{/if}
			<TableButton variant="primary" onclick={() => onresume(entry.type)} class="resume-btn">
				<Play size={17} fill="currentColor" /> Spiel fortsetzen
				<span class="sr-only">: {entry.game}</span>
			</TableButton>
		</article>
	{/each}
	<TableButton variant="outline" onclick={onnew} class="new-btn">
		<Plus size={18} /> Neues Spiel
	</TableButton>
</section>

<style>
	.resume {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.eyebrow {
		margin: 0 0 -4px;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}

	.entry {
		display: flex;
		flex-direction: column;
	}

	.entry.listed {
		padding: 14px;
		border-radius: 18px;
		background: var(--paper-sunk);
		box-shadow: inset 0 0 0 1px var(--line);
	}

	.game {
		margin: 4px 0 2px;
		font-size: 13px;
		font-weight: 700;
		color: var(--muted-ink);
	}

	h2 {
		margin: 0;
		font-family: var(--font-serif);
		font-size: 26px;
		font-weight: 600;
		line-height: 1.15;
	}

	.listed h2 {
		font-size: 22px;
	}

	.meta {
		margin: 4px 0 0;
		font-size: 14px;
		color: var(--muted-ink);
	}

	.score {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 10px;
		margin-top: 12px;
		font-size: 13px;
		font-weight: 750;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.score b {
		font-family: var(--font-serif);
		font-size: 28px;
		font-weight: 600;
		color: var(--ink);
	}

	.score.three b {
		font-size: 24px;
	}

	.resume :global(.resume-btn) {
		width: 100%;
		min-height: 52px;
		margin-top: 16px;
		font-size: 16px;
	}

	.resume :global(.new-btn) {
		width: 100%;
		min-height: 52px;
		margin-top: 4px;
		font-size: 16px;
	}
</style>
