<script lang="ts">
	import { ArrowLeft, Bot, Settings, WifiOff } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import DreierTable from '$lib/components/dreier/dreier-table.svelte';
	import RulesSheet from '$lib/components/dreier/rules-sheet.svelte';
	import CardFan from '$lib/components/practice/card-fan.svelte';
	import PracticeTable from '$lib/components/practice/practice-table.svelte';
	import ResumeCard from '$lib/components/practice/resume-card.svelte';
	import SettingsSheet from '$lib/components/practice/settings-sheet.svelte';
	import SetupForm from '$lib/components/practice/setup-form.svelte';
	import { disposeDreierWorker } from '$lib/dreier/ai/client';
	import { newMatch as newDreierMatch } from '$lib/dreier/match';
	import { DreierGame } from '$lib/practice/dreier-game.svelte';
	import { warmOfflineCache } from '$lib/practice/offline';
	import { PracticeGame } from '$lib/practice/practice-game.svelte';
	import {
		DEFAULT_SETTINGS,
		DEFAULT_SETUP,
		loadGameType,
		loadSavedDreierGame,
		loadSavedGame,
		loadSettings,
		loadSetup,
		saveGameType,
		saveSettings,
		saveSetup,
		type GameType,
		type PracticeSettings,
		type SavedDreierGame,
		type SavedGame
	} from '$lib/practice/storage';
	import { disposeComputerWorker } from '$lib/schnapsen/ai/client';
	import type { Card } from '$lib/schnapsen/cards';
	import { newMatch, type MatchSettings } from '$lib/schnapsen/match';
	import { randomSeed } from '$lib/schnapsen/random';

	type Screen = 'loading' | 'resume' | 'setup' | 'table';

	let screen = $state<Screen>('loading');
	let settings = $state<PracticeSettings>({ ...DEFAULT_SETTINGS });
	let setup = $state<MatchSettings>({ ...DEFAULT_SETUP });
	let gameType = $state<GameType>('schnapsen');
	let saved = $state.raw<SavedGame | null>(null);
	let savedDreier = $state.raw<SavedDreierGame | null>(null);
	let game = $state.raw<PracticeGame | null>(null);
	let dreier = $state.raw<DreierGame | null>(null);
	let settingsOpen = $state(false);
	let rulesOpen = $state(false);

	const savedTypes = $derived<GameType[]>([
		...(saved ? (['schnapsen'] as const) : []),
		...(savedDreier ? (['dreier'] as const) : [])
	]);

	const heroCards: Card[] = [
		{ suit: 'herz', rank: 'K' },
		{ suit: 'eichel', rank: 'A' },
		{ suit: 'gruen', rank: 'O' }
	];

	function loadSaved() {
		saved = loadSavedGame();
		savedDreier = loadSavedDreierGame();
	}

	onMount(() => {
		settings = loadSettings();
		setup = loadSetup();
		gameType = loadGameType();
		loadSaved();
		screen = saved || savedDreier ? 'resume' : 'setup';
		warmOfflineCache();
		return () => {
			game?.dispose();
			dreier?.dispose();
			disposeComputerWorker();
			disposeDreierWorker();
		};
	});

	function closeTables() {
		game?.dispose();
		dreier?.dispose();
		game = null;
		dreier = null;
	}

	function openTable(next: PracticeGame | DreierGame) {
		closeTables();
		if (next instanceof DreierGame) dreier = next;
		else game = next;
		screen = 'table';
		window.scrollTo(0, 0);
	}

	function start(type: GameType, choice: MatchSettings) {
		setup = choice;
		gameType = type;
		saveSetup(choice);
		saveGameType(type);
		if (type === 'dreier') {
			openTable(
				new DreierGame(newDreierMatch(choice, randomSeed()), {
					settings: () => settings,
					deal: true
				})
			);
		} else {
			openTable(
				new PracticeGame(newMatch(choice, randomSeed()), { settings: () => settings, deal: true })
			);
		}
	}

	function resume(type: GameType) {
		if (type === 'dreier') {
			const current = loadSavedDreierGame() ?? savedDreier;
			if (current) {
				openTable(
					new DreierGame(current.match, {
						settings: () => settings,
						handOrder: current.handOrder
					})
				);
				return;
			}
		} else {
			const current = loadSavedGame() ?? saved;
			if (current) {
				openTable(
					new PracticeGame(current.match, {
						settings: () => settings,
						handOrder: current.handOrder
					})
				);
				return;
			}
		}
		screen = 'setup';
	}

	function leaveTable() {
		closeTables();
		loadSaved();
		screen = saved || savedDreier ? 'resume' : 'setup';
	}

	/** "Andere Einstellungen" after a Partie: the setup, preset to the last choice. */
	function changeSetup(type: GameType, last: MatchSettings) {
		setup = { level: last.level, mode: last.mode, deck: last.deck };
		gameType = type;
		closeTables();
		loadSaved();
		screen = 'setup';
	}

	function changeSettings(next: PracticeSettings) {
		const sortSwitchedOn = next.autoSort && !settings.autoSort;
		settings = next;
		saveSettings(next);
		if (sortSwitchedOn) {
			game?.sortNow();
			dreier?.sortNow();
		}
	}

	const settingsOf = (match: MatchSettings): MatchSettings => ({
		level: match.level,
		mode: match.mode,
		deck: match.deck
	});
</script>

<svelte:head>
	<title>Gegen den Computer üben | bummal</title>
	<meta
		name="description"
		content="Schnapsen gegen Resi oder Dreierschnapsen gegen Franz und Resi üben: drei Stärken, Bummal oder Einzelspiel, doppeldeutsche oder französische Karten. Läuft auch offline."
	/>
</svelte:head>

<div class="practice" class:at-table={screen === 'table'}>
	{#if screen === 'table' && dreier}
		<DreierTable
			game={dreier}
			{settings}
			onsettings={changeSettings}
			onleave={leaveTable}
			onagain={() => start('dreier', settingsOf(dreier!.match))}
			onchangesetup={() => changeSetup('dreier', dreier!.match)}
		/>
	{:else if screen === 'table' && game}
		<PracticeTable
			{game}
			{settings}
			onsettings={changeSettings}
			onleave={leaveTable}
			onagain={() => start('schnapsen', settingsOf(game!.match))}
			onchangesetup={() => changeSetup('schnapsen', game!.match)}
		/>
	{:else}
		<div class="setup-screen">
			<header class="setup-bar">
				<a class="icon-btn" href={resolve('/')} aria-label="Zur Startseite">
					<ArrowLeft size={20} strokeWidth={2.2} />
				</a>
				<span class="brand">bummal</span>
				<button
					type="button"
					class="icon-btn"
					aria-label="Einstellungen"
					onclick={() => (settingsOpen = true)}
				>
					<Settings size={20} strokeWidth={2.1} />
				</button>
			</header>

			<main class="content">
				<div class="intro">
					<div class="hero-fan">
						<CardFan deck={setup.deck} cards={heroCards} width={58} spread={11} />
						<span class="bot" aria-hidden="true"><Bot size={20} strokeWidth={2.2} /></span>
					</div>
					<h1>Gegen den Computer</h1>
					<p>
						Schnapsen zu zweit gegen Resi oder zu dritt gegen Franz und Resi. Ohne Anmeldung, auch
						offline.
					</p>
				</div>

				<div class="paper">
					{#if screen === 'loading'}
						<div class="placeholder" aria-busy="true"></div>
					{:else if screen === 'resume' && (saved || savedDreier)}
						<ResumeCard
							schnapsen={saved}
							dreier={savedDreier}
							onresume={resume}
							onnew={() => (screen = 'setup')}
						/>
					{:else}
						<h2 class="form-title">Neues Spiel</h2>
						<SetupForm
							initial={setup}
							initialGame={gameType}
							saved={savedTypes}
							onstart={start}
							onrules={() => (rulesOpen = true)}
						/>
						{#if saved || savedDreier}
							<button type="button" class="back-link" onclick={() => (screen = 'resume')}>
								Zurück zur laufenden Partie
							</button>
						{/if}
					{/if}
				</div>

				<p class="offline-note">
					<WifiOff size={14} strokeWidth={2.2} class="inline-block align-[-2px]" /> Einmal geöffnet, funktioniert
					das Üben auch ohne Internet.
				</p>
			</main>
		</div>
		<SettingsSheet
			open={settingsOpen}
			{settings}
			onchange={changeSettings}
			onclose={() => (settingsOpen = false)}
			onrules={() => {
				settingsOpen = false;
				rulesOpen = true;
			}}
		/>
		<RulesSheet open={rulesOpen} onclose={() => (rulesOpen = false)} />
	{/if}
</div>

<style>
	.practice {
		--felt-1: #22765d;
		--felt-2: #155343;
		--felt-3: #0d3129;
		--paper: #fffdf7;
		--paper-sunk: #f4eee2;
		--paper-hover: #f3ecdf;
		--paper-edge: #c9b99c;
		--card-cream: #fffaf2;
		--selected-bg: #fff4ec;
		--ink: #17332d;
		--muted-ink: #5e6d65;
		--accent-ink: #b4562f;
		--struck: #a59c8c;
		--line: #ddd4c5;
		--line-strong: #b9ad97;
		--orange: #d97745;
		--orange-hover: #c76737;
		--orange-deep: #a9532c;
		--orange-soft: #ee9a69;
		--on-orange: #fffaf2;
		--cream: #fffaf2;
		--felt-text: #d8e7de;
		--felt-muted: #b8d1c3;
		--switch-off: #cfc6b5;
		--focus: #f2b089;
		--font-serif: ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif;

		position: fixed;
		inset: 0;
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior: none;
		color: var(--cream);
		background: radial-gradient(
			ellipse 95% 62% at 50% 42%,
			var(--felt-1) 0%,
			var(--felt-2) 55%,
			var(--felt-3) 100%
		);
		-webkit-text-size-adjust: 100%;
	}

	.practice::before {
		content: '';
		position: fixed;
		inset: 0;
		pointer-events: none;
		opacity: 0.18;
		mix-blend-mode: overlay;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
	}

	.practice.at-table {
		overflow: hidden;
	}

	:global(.dark) .practice {
		--felt-1: #1a5f4b;
		--felt-2: #0f4033;
		--felt-3: #07201a;
		--paper: #efe6d4;
		--paper-sunk: #e3d8c2;
		--paper-hover: #e6dcc8;
		--paper-edge: #a8987a;
		--selected-bg: #f6e2d1;
		--ink: #142c26;
		--muted-ink: #4f5d55;
		--accent-ink: #a14b27;
		--struck: #938a79;
		--line: #cfc3ad;
		--line-strong: #a99c84;
		--orange: #e0804e;
		--orange-hover: #d17241;
		--orange-deep: #9c4b26;
		--on-orange: #1b140f;
		--felt-text: #cfe0d6;
		--switch-off: #bdb29e;
	}

	.setup-screen {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: 100%;
	}

	.setup-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: max(8px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 0
			max(10px, env(safe-area-inset-left));
	}

	.brand {
		font-family: var(--font-serif);
		font-size: 19px;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: var(--felt-muted);
	}

	.icon-btn {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.07);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.15);
		color: var(--cream);
		cursor: pointer;
	}

	.icon-btn:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	.content {
		width: 100%;
		max-width: 31rem;
		margin: 0 auto;
		padding: 6px 16px max(24px, env(safe-area-inset-bottom));
	}

	.intro {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.hero-fan {
		position: relative;
		margin: 4px 0 10px;
		filter: drop-shadow(0 14px 22px rgb(0 0 0 / 0.3));
	}

	.bot {
		position: absolute;
		right: -6px;
		bottom: -4px;
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 999px;
		background: var(--orange);
		color: var(--on-orange);
		box-shadow:
			0 0 0 3px var(--felt-2),
			0 6px 14px rgb(0 0 0 / 0.3);
	}

	h1 {
		margin: 0;
		font-family: var(--font-serif);
		font-size: clamp(30px, 8.5vw, 40px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.03em;
	}

	.intro p {
		max-width: 22rem;
		margin: 8px 0 0;
		font-size: 15px;
		line-height: 1.45;
		color: var(--felt-text);
	}

	.paper {
		margin-top: 20px;
		padding: 20px 18px 18px;
		border-radius: 24px;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 24px 60px rgb(0 0 0 / 0.32);
	}

	.placeholder {
		min-height: 420px;
	}

	.form-title {
		margin: 0 0 16px;
		font-family: var(--font-serif);
		font-size: 26px;
		font-weight: 600;
		line-height: 1.1;
	}

	.back-link {
		display: block;
		width: 100%;
		min-height: 44px;
		margin-top: 8px;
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

	.offline-note {
		margin: 16px 0 0;
		text-wrap: balance;
		font-size: 12.5px;
		color: var(--felt-muted);
		text-align: center;
	}

	@media (max-height: 760px) and (max-aspect-ratio: 5/4) {
		.hero-fan :global(.fan) {
			--w: 44px !important;
		}

		.hero-fan {
			margin-bottom: 6px;
		}

		.bot {
			width: 32px;
			height: 32px;
		}

		h1 {
			font-size: clamp(28px, 7.5vw, 36px);
		}
	}

	@media (max-height: 620px) {
		.intro p {
			display: none;
		}

		.paper {
			margin-top: 14px;
		}
	}

	/* Phone landscape: a compact title row, the form gets the height. */
	@media (max-height: 500px) and (min-aspect-ratio: 5/4) {
		.setup-bar {
			position: absolute;
			top: 0;
			right: 0;
			left: 0;
			z-index: 1;
		}

		.brand {
			visibility: hidden;
		}

		.content {
			padding-top: max(10px, env(safe-area-inset-top));
		}

		.hero-fan,
		.intro p {
			display: none;
		}

		h1 {
			font-size: 26px;
			line-height: 44px;
		}

		.paper {
			margin-top: 10px;
		}
	}

	@media (min-width: 640px) {
		.paper {
			padding: 26px 26px 22px;
		}

		.content {
			padding-top: 18px;
		}
	}

	@media (min-height: 860px) and (min-width: 640px) {
		.content {
			padding-top: 5vh;
		}
	}
</style>
