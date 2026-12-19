<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import type { Card, DeckStyle } from '$lib/schnapsen/cards';
	import type { Level, MatchMode, MatchSettings } from '$lib/schnapsen/match';
	import CardFan from './card-fan.svelte';
	import OptionTiles from './option-tiles.svelte';
	import TableButton from './table-button.svelte';

	/** Stärke, Partie and Karten, then start. */
	let {
		initial,
		replacing,
		onstart
	}: {
		initial: MatchSettings;
		/** A saved match exists and will be replaced. */
		replacing: boolean;
		onstart: (setup: MatchSettings) => void;
	} = $props();

	// The form starts from the last used setup; later prop changes must not reset the choice.
	const start = untrack(() => initial);
	let level = $state<Level>(start.level);
	let mode = $state<MatchMode>(start.mode);
	let deck = $state<DeckStyle>(start.deck);

	const levels: { value: Level; title: string; detail: string }[] = [
		{ value: 'leicht', title: 'Leicht', detail: 'Spielt zufällig' },
		{ value: 'mittel', title: 'Mittel', detail: 'Spielt solide' },
		{ value: 'schwer', title: 'Schwer', detail: 'Zählt mit' }
	];
	const modes: { value: MatchMode; title: string; detail: string }[] = [
		{ value: 'bummerl', title: 'Bummal', detail: '7 Punkte' },
		{ value: 'single', title: 'Einzelspiel', detail: 'Ein Spiel' }
	];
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
		onstart({ level, mode, deck });
	}
</script>

<form class="setup" onsubmit={submit}>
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
		{#if replacing}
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
