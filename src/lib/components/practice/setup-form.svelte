<script lang="ts">
	import { ArrowRight, BookOpen } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import type { GameType } from '$lib/practice/storage';
	import type { Card, DeckStyle } from '$lib/schnapsen/cards';
	import type { Level, MatchMode, MatchSettings } from '$lib/schnapsen/match';
	import CardFan from './card-fan.svelte';
	import OptionTiles from './option-tiles.svelte';
	import TableButton from './table-button.svelte';

	/** Spiel (Schnapsen or Dreierschnapsen), Stärke, Partie and Karten, then start. */
	let {
		initial,
		initialGame,
		saved,
		onstart,
		onrules
	}: {
		initial: MatchSettings;
		initialGame: GameType;
		/** Game types with a running Partie, which a new one replaces. */
		saved: readonly GameType[];
		onstart: (game: GameType, setup: MatchSettings) => void;
		/** Opens the Dreierschnapsen rules. */
		onrules: () => void;
	} = $props();

	// The form starts from the last used setup; later prop changes must not reset the choice.
	const start = untrack(() => initial);
	let game = $state<GameType>(untrack(() => initialGame));
	let level = $state<Level>(start.level);
	let mode = $state<MatchMode>(start.mode);
	let deck = $state<DeckStyle>(start.deck);

	const games: { value: GameType; title: string; detail: string }[] = [
		{ value: 'schnapsen', title: 'Schnapsen', detail: 'Zu zweit gegen Resi' },
		{ value: 'dreier', title: 'Dreierschnapsen', detail: 'Zu dritt gegen Franz und Resi' }
	];
	const levels: { value: Level; title: string; detail: string }[] = [
		{ value: 'leicht', title: 'Leicht', detail: 'Spielt zufällig' },
		{ value: 'mittel', title: 'Mittel', detail: 'Spielt solide' },
		{ value: 'schwer', title: 'Schwer', detail: 'Zählt mit' }
	];
	const modes = $derived<{ value: MatchMode; title: string; detail: string }[]>([
		{ value: 'bummerl', title: 'Bummal', detail: game === 'dreier' ? '24 Punkte' : '7 Punkte' },
		{ value: 'single', title: 'Einzelspiel', detail: 'Ein Spiel' }
	]);
	const decks: { value: DeckStyle; title: string; detail: string }[] = [
		{ value: 'doppeldeutsch', title: 'Doppeldeutsch', detail: 'Herz, Schelle, Grün, Eichel' },
		{ value: 'franzoesisch', title: 'Französisch', detail: 'Herz, Karo, Pik, Treff' }
	];
	const previewCards: Card[] = [
		{ suit: 'eichel', rank: 'O' },
		{ suit: 'herz', rank: 'A' },
		{ suit: 'schelle', rank: 'K' }
	];

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onstart(game, { level, mode, deck });
	}
</script>

<form class="setup" onsubmit={submit}>
	<div class="game">
		<OptionTiles legend="Spiel" name="game" options={games} bind:value={game} />
		{#if game === 'dreier'}
			<button type="button" class="rules" onclick={onrules}>
				<BookOpen size={16} strokeWidth={2.2} /> Regeln für Dreierschnapsen
			</button>
		{/if}
	</div>
	<OptionTiles legend="Stärke" name="level" options={levels} bind:value={level} />
	<OptionTiles legend="Partie" name="mode" options={modes} bind:value={mode} />
	<OptionTiles legend="Karten" name="deck" options={decks} bind:value={deck}>
		{#snippet preview(style)}
			<CardFan deck={style} cards={previewCards} width={34} />
		{/snippet}
	</OptionTiles>

	<div class="start">
		<TableButton variant="primary" type="submit" class="start-btn">
			Spiel starten <ArrowRight size={19} />
		</TableButton>
		{#if saved.includes(game)}
			<p class="note">Die laufende Partie wird dabei beendet.</p>
		{/if}
	</div>
</form>

<style>
	.setup {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.game {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.rules {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 7px;
		min-height: 44px;
		padding: 0 2px;
		border: 0;
		background: transparent;
		color: var(--accent-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.rules:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	/* Keeps "Spiel starten" in reach on phones while the options scroll. */
	.start {
		position: sticky;
		bottom: 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: -8px -18px -18px;
		padding: 18px 18px max(16px, env(safe-area-inset-bottom));
		border-radius: 0 0 24px 24px;
		background: linear-gradient(to bottom, transparent, var(--paper) 18px);
	}

	@media (min-width: 640px) {
		.start {
			margin: -8px -26px -22px;
			padding: 18px 26px 22px;
		}
	}

	.start :global(.start-btn) {
		width: 100%;
		min-height: 54px;
		font-size: 17px;
	}

	.note {
		margin: 0;
		font-size: 13px;
		text-align: center;
		color: var(--muted-ink);
	}
</style>
