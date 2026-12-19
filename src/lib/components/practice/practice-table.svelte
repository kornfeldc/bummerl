<script lang="ts">
	import { commandForKey } from '$lib/practice/keys';
	import { createAnchors, createFlights } from '$lib/practice/motion';
	import type { PracticeGame } from '$lib/practice/practice-game.svelte';
	import { unlockSound } from '$lib/practice/sound';
	import type { PracticeSettings } from '$lib/practice/storage';
	import type { MatchMode, Level } from '$lib/schnapsen/match';
	import { rankName } from '$lib/schnapsen/cards';
	import ActionBar from './action-bar.svelte';
	import OpponentArea from './opponent-area.svelte';
	import OpponentFirstTrick from './opponent-first-trick.svelte';
	import PlayerHand from './player-hand.svelte';
	import PlayerStatus from './player-status.svelte';
	import ResignSheet from './resign-sheet.svelte';
	import ResultSheet from './result-sheet.svelte';
	import ScoreChip from './score-chip.svelte';
	import SettingsSheet from './settings-sheet.svelte';
	import Sheet from './sheet.svelte';
	import ScoreSheet from './score-sheet.svelte';
	import TableTopBar from './table-top-bar.svelte';
	import Talon from './talon.svelte';
	import TrickArea from './trick-area.svelte';
	import TrickOverview from './trick-overview.svelte';

	let {
		game,
		settings,
		onsettings,
		onleave,
		onagain,
		onchangesetup
	}: {
		game: PracticeGame;
		settings: PracticeSettings;
		onsettings: (settings: PracticeSettings) => void;
		onleave: () => void;
		onagain: () => void;
		onchangesetup: () => void;
	} = $props();

	const flights = createFlights();
	const anchors = createAnchors();

	let sheet = $state<'settings' | 'resign' | 'tricks' | 'first-trick' | null>(null);

	const LEVEL_NAMES: Record<Level, string> = {
		leicht: 'Leicht',
		mittel: 'Mittel',
		schwer: 'Schwer'
	};
	const MODE_NAMES: Record<MatchMode, string> = { bummerl: 'Bummal', single: 'Einzelspiel' };

	const match = $derived(game.match);
	const view = $derived(game.view);
	const deck = $derived(match.deck);
	const subtitle = $derived(`${LEVEL_NAMES[match.level]} · ${MODE_NAMES[match.mode]}`);
	const yourTurn = $derived(game.canAct);

	const pairNames = $derived(`${rankName(deck, 'K')} oder ${rankName(deck, 'O')}`);

	const slotText = $derived.by(() => {
		if (game.dealing) return 'Karten werden gegeben';
		if (game.phase !== 'play') return '';
		if (yourTurn) {
			return game.announceSuit ? `${pairNames} spielen` : 'Du spielst aus';
		}
		if (view.turn === 'computer' || game.thinking) return 'Resi spielt aus';
		return '';
	});

	const caption = $derived.by(() => {
		if (game.phase !== 'play' || game.dealing) return '';
		if (game.taker) return game.taker === 'player' ? 'Dein Stich' : 'Stich für Resi';
		if (yourTurn && game.table.length > 0) return view.strict ? 'Farbe bekennen' : 'Du bist dran';
		if (game.thinking && game.table.length > 0) return 'Resi überlegt';
		return '';
	});

	const hint = $derived.by(() => {
		if (game.phase !== 'play') return '';
		if (game.dealing) return 'Karten werden gegeben …';
		if (game.thinking) return 'Resi überlegt …';
		if (!yourTurn) return '';
		if (game.table.length === 0) return 'Tippe auf eine Karte, um auszuspielen.';
		return view.strict
			? 'Farbzwang: Farbe bekennen und, wenn möglich, stechen.'
			: 'Talon offen: Du darfst jede Karte zugeben.';
	});

	function isTyping(target: EventTarget | null): boolean {
		return target instanceof HTMLElement && target.closest('input, textarea, select') !== null;
	}

	function onkeydown(event: KeyboardEvent) {
		unlockSound();
		if (event.defaultPrevented || isTyping(event.target)) return;
		const command = commandForKey(event);
		if (!command) return;
		if (sheet !== null) return;
		if (game.phase !== 'play') {
			// The result sheet's focused button handles Enter natively.
			const onButton = event.target instanceof HTMLButtonElement;
			if (command.type === 'continue' && !onButton && game.phase === 'result') {
				event.preventDefault();
				game.next();
			}
			return;
		}
		if (command.type === 'continue') return;
		event.preventDefault();
		switch (command.type) {
			case 'play':
				game.playIndex(command.index);
				break;
			case 'announce':
				game.cycleAnnounce();
				break;
			case 'exchange':
				game.exchangeTrump();
				break;
			case 'close':
				game.closeTalon();
				break;
			case 'cancel':
				game.cancel();
				break;
		}
	}

	function resign() {
		sheet = null;
		game.resign();
	}
</script>

<svelte:window {onkeydown} onpointerdown={unlockSound} />

<div class="table-root">
	<div class="bar">
		<TableTopBar
			{subtitle}
			canResign={match.winner === null}
			onclose={onleave}
			onresign={() => (sheet = 'resign')}
			onsettings={() => (sheet = 'settings')}
		/>
	</div>

	<div class="main">
		<section class="table" aria-label="Spieltisch">
			<div class="strip"><ScoreChip {match} /></div>

			<div class="opponent">
				<OpponentArea
					{view}
					{deck}
					thinking={game.thinking}
					flash={game.flash}
					{flights}
					{anchors}
					onfirsttrick={() => (sheet = 'first-trick')}
				/>
			</div>

			<div class="center">
				<Talon {view} {deck} dealing={game.dealing} {flights} {anchors} />
				<TrickArea
					table={game.table}
					{deck}
					trickWinner={game.trickWinner}
					taker={game.taker}
					{slotText}
					{caption}
					highlight={yourTurn && game.table.length === 0}
					{flights}
					{anchors}
				/>
			</div>

			<div class="controls">
				<div class="status">
					<PlayerStatus
						{view}
						{deck}
						flash={game.flash}
						{anchors}
						ontricks={() => (sheet = 'tricks')}
					/>
				</div>

				<div class="actions">
					<ActionBar
						{deck}
						options={game.announcements}
						announceSuit={game.announceSuit}
						canExchange={game.canExchange}
						canClose={game.canClose}
						closeArmed={game.closeArmed}
						{hint}
						onannounce={(suit) => game.toggleAnnounce(suit)}
						onexchange={() => game.exchangeTrump()}
						onclose={() => game.closeTalon()}
					/>
				</div>
			</div>

			<div class="hand">
				<PlayerHand
					hand={game.hand}
					{deck}
					playable={game.playable}
					{yourTurn}
					announcing={game.announceSuit !== null}
					{flights}
					{anchors}
					onplay={(card) => game.play(card)}
					onreorder={(from, to) => game.reorder(from, to)}
				/>
			</div>
		</section>

		<aside class="panel" aria-label="Spielstand">
			<ScoreSheet {match} />
		</aside>
	</div>

	<p class="sr-only" aria-live="polite" aria-atomic="true">{game.message}</p>
</div>

<SettingsSheet
	open={sheet === 'settings'}
	{settings}
	onchange={onsettings}
	onclose={() => (sheet = null)}
/>
<ResignSheet open={sheet === 'resign'} onconfirm={resign} onclose={() => (sheet = null)} />
<Sheet open={sheet === 'tricks'} title="Stiche" xwide onclose={() => (sheet = null)}>
	<TrickOverview {match} {view} />
</Sheet>
<Sheet open={sheet === 'first-trick'} title="1. Stich Resi" wide onclose={() => (sheet = null)}>
	<OpponentFirstTrick trick={view.opponentFirstTrick} {deck} />
</Sheet>
<ResultSheet
	{match}
	open={sheet === null && game.phase !== 'play'}
	onnext={() => game.next()}
	{onagain}
	onsettings={onchangesetup}
/>

<style>
	.table-root {
		/*
		 * One size for every card on the table: your hand, the computer's hand, talon, trump card and
		 * trick. It is the largest size at which your five overlapping cards fit the width (--fit-w)
		 * and the computer's hand, the middle row and your hand fit the height next to the controls
		 * (--chrome, set per layout, plus the keyboard hints where they show). The middle row takes
		 * 1.95 card widths; of the two hands, --opp-show and --hand-show card widths are visible (all
		 * 1.6 of a card, or less on short screens, where they run off the edges). The divisor adds a
		 * little air for the fanned and lifted cards.
		 */
		--fit-w: calc((100vw - 32px) / 4.32);
		--chrome: 308px;
		--kbd: 0px;
		--opp-show: 1.6;
		--hand-show: 1.6;
		--card-w: min(
			var(--fit-w),
			calc(
				(
						100dvh - var(--chrome) - var(--kbd) - env(safe-area-inset-top) -
							env(safe-area-inset-bottom)
					) /
					(var(--opp-show) + var(--hand-show) + 2.15)
			)
		);
		--gutter: 16px;
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100dvh;
		overflow: hidden;
		color: var(--cream);
	}

	.main {
		display: flex;
		flex: 1;
		min-height: 0;
	}

	.table {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		padding: 0 max(var(--gutter), env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom))
			max(var(--gutter), env(safe-area-inset-left));
	}

	.strip {
		display: flex;
		justify-content: center;
		margin-top: 6px;
	}

	.opponent {
		margin-top: 10px;
	}

	.center {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: clamp(18px, 8vw, 80px);
		min-height: 0;
	}

	/* Points and actions are rows of the table; phone landscape stacks them in the right column. */
	.controls {
		display: contents;
	}

	/* The points row spans exactly your hand: points left, "Stiche" right. */
	.status {
		width: min(100%, max(320px, calc(var(--card-w) * 4.32)));
		margin: 0 auto 8px;
	}

	.actions {
		margin-bottom: 2px;
	}

	.panel {
		display: none;
	}

	/* Short phones (e.g. 320 × 568): tighter spacing. */
	@media (max-height: 700px) and (aspect-ratio < 5/4) {
		.table-root {
			--chrome: 303px;
		}

		.strip {
			margin-top: 2px;
		}

		.opponent {
			margin-top: 6px;
		}

		.center :global(.caption) {
			margin-top: 8px;
		}

		.status {
			margin-bottom: 6px;
		}
	}

	/*
	 * Landscape up to 759px high (phones, the unfolded Duo held sideways, short windows): points,
	 * score chip and actions move into a right-hand column, and the hands run off the edges.
	 */
	@media (min-aspect-ratio: 5/4) and (max-height: 759px),
		(min-aspect-ratio: 5/4) and (max-width: 859px) {
		.table-root {
			/* The right-hand column takes up to 232px plus an 18px gap. */
			--fit-w: calc((100vw - 282px) / 4.32);
			--chrome: 103px;
			--opp-show: 1;
			--hand-show: 1.3;
			--who-order: 1;
			--opp-mask: linear-gradient(to bottom, transparent, #000 45%);
		}

		.bar {
			position: absolute;
			top: 0;
			right: 0;
			left: 0;
			z-index: 4;
			pointer-events: none;
		}

		.bar :global(.topbar > *) {
			pointer-events: auto;
		}

		.bar :global(.title) {
			visibility: hidden;
		}

		.table {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(190px, 232px);
			grid-template-rows: auto minmax(0, 1fr) auto;
			column-gap: 18px;
			padding-top: max(6px, env(safe-area-inset-top));
		}

		.strip {
			grid-column: 2;
			grid-row: 1;
			align-items: flex-start;
			margin-top: 54px;
		}

		.strip :global(.chip) {
			gap: 7px;
			padding-right: 12px;
		}

		.opponent {
			grid-column: 1;
			grid-row: 1;
			margin-top: calc(-1 * max(6px, env(safe-area-inset-top)));
		}

		.center {
			grid-column: 1;
			grid-row: 2;
		}

		/*
		 * Spans the middle and hand rows, so a tall stack of action buttons never squeezes the card
		 * rows. The points sit centred in the space above the buttons.
		 */
		.controls {
			display: flex;
			flex-direction: column;
			gap: 10px;
			grid-column: 2;
			grid-row: 2 / 4;
			min-height: 0;
		}

		.status {
			width: auto;
			margin: auto 0;
		}

		.status :global(.status) {
			flex-direction: column;
			align-items: stretch;
			gap: 10px;
		}

		.status :global(.points) {
			justify-content: center;
		}

		.status :global(.tricks-btn) {
			justify-content: center;
		}

		.actions {
			margin-bottom: max(8px, env(safe-area-inset-bottom));
		}

		.actions :global(.actions) {
			flex-direction: column;
			min-height: 0;
		}

		.actions :global(.actions.many) {
			display: grid;
			grid-template-columns: 1fr 1fr;
		}

		.actions :global(.actions > .tbtn) {
			flex: none;
			max-width: none;
			min-height: 44px;
		}

		.table {
			padding-bottom: 0;
		}

		.hand {
			grid-column: 1;
			grid-row: 3;
			height: calc(var(--card-w) * var(--hand-show) + 6px);
		}

		.hand :global(.hand) {
			padding-top: 4px;
		}

		.center :global(.caption) {
			margin-top: 6px;
		}
	}

	/* Upright unfolded Duo and tablets: the phone layout with more room. */
	@media (min-width: 600px) and (aspect-ratio < 5/4) {
		.table-root {
			--fit-w: calc((100vw - 56px) / 4.32);
			--chrome: 312px;
			--gutter: 28px;
		}

		.actions {
			width: 100%;
			max-width: 560px;
			margin-inline: auto;
		}

		.actions :global(.tbtn) {
			min-height: 50px;
			font-size: 15px;
		}
	}

	/*
	 * Portrait screens that are not tall for their width (most phones in the browser, the folded and
	 * the upright unfolded Duo): the score chip takes the title's place, the buttons get flatter and
	 * the gaps tighter, so the cards can grow.
	 */
	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) {
		.table-root {
			--chrome: 254px;
		}

		.opponent {
			margin-top: 4px;
		}

		.center :global(.caption) {
			margin-top: 6px;
		}

		.status {
			margin-bottom: 6px;
		}

		.actions :global(.actions) {
			min-height: 44px;
		}

		.actions :global(.tbtn) {
			min-height: 44px;
		}
	}

	/* Below 360px the chip stays in its own row under the top bar. */
	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) and (max-width: 359px) {
		.table-root {
			--chrome: 296px;
		}
	}

	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) and (min-width: 360px) {
		.bar :global(.title) {
			visibility: hidden;
		}

		.strip {
			position: absolute;
			top: calc(max(6px, env(safe-area-inset-top)) + 2px);
			left: 50%;
			z-index: 5;
			margin: 0;
			translate: -50% 0;
		}
	}

	/* Between the close and the flag button there is room for the score only. */
	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) and (min-width: 360px) and (max-width: 439px) {
		.strip :global(.tag) {
			display: none;
		}

		.strip :global(.chip) {
			padding-left: 14px;
		}
	}

	/*
	 * Still short (the folded Duo, the unfolded Duo upright, phones under 360px): the computer's
	 * cards show only their lower part, fading in under the top bar, and your hand runs off the
	 * bottom edge.
	 */
	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 3/5) and (max-height: 1000px),
		(aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) and (max-width: 359px) {
		.table-root {
			--chrome: 236px;
			--opp-show: 1;
			--hand-show: 1.3;
			--who-order: 1;
			--opp-mask: linear-gradient(to bottom, transparent, #000 45%);
		}

		.table {
			padding-bottom: 0;
		}

		.hand {
			height: calc(var(--card-w) * var(--hand-show) + 8px);
		}
	}

	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) and (max-width: 359px) {
		.table-root {
			--chrome: 278px;
		}
	}

	/*
	 * Unfolded landscape, tablets and desktop: table plus a side panel with the paper score sheet.
	 * The height sets the card size.
	 */
	@media (min-width: 860px) and (min-height: 760px) and (min-aspect-ratio: 5/4) {
		.table-root {
			--fit-w: 100vw;
			--chrome: 275px;
			--gutter: 28px;
			--panel-w: clamp(250px, 27vw, 340px);
		}

		/* Centre the title over the table, not over table and panel. */
		.bar :global(.title) {
			margin-right: calc(var(--panel-w) - 6px);
		}

		.table {
			padding-bottom: max(16px, env(safe-area-inset-bottom));
		}

		.panel {
			display: block;
			flex: none;
			width: var(--panel-w);
			padding: 8px max(20px, env(safe-area-inset-right)) 20px 0;
			overflow: auto;
		}

		.strip {
			display: none;
		}

		.actions {
			width: 100%;
			max-width: 580px;
			margin-inline: auto;
		}

		.actions :global(.tbtn) {
			min-height: 50px;
			font-size: 15px;
		}
	}

	@media (min-width: 1100px) and (min-height: 760px) {
		.bar :global(.topbar) {
			padding: 14px 20px 4px;
		}
	}

	/* Same condition as KeyHint: the number keys under your cards take one more line. */
	@media (min-width: 1100px) and (min-height: 760px) and (hover: hover) and (pointer: fine) {
		.table-root {
			--kbd: 22px;
		}
	}
</style>
