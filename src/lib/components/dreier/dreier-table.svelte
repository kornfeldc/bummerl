<script lang="ts">
	import PlayerHand from '$lib/components/practice/player-hand.svelte';
	import ResignSheet from '$lib/components/practice/resign-sheet.svelte';
	import SettingsSheet from '$lib/components/practice/settings-sheet.svelte';
	import Sheet from '$lib/components/practice/sheet.svelte';
	import TableTopBar from '$lib/components/practice/table-top-bar.svelte';
	import { SEAT_NAMES, type ContractId, type Level, type MatchMode } from '$lib/dreier';
	import type { DreierGame } from '$lib/practice/dreier-game.svelte';
	import { commandForKey } from '$lib/practice/keys';
	import { createAnchors, createFlights } from '$lib/practice/motion';
	import { unlockSound } from '$lib/practice/sound';
	import type { PracticeSettings } from '$lib/practice/storage';
	import { rankName } from '$lib/schnapsen/cards';
	import ActionRow from './action-row.svelte';
	import CallOut from './call-out.svelte';
	import ContractBanner from './contract-banner.svelte';
	import DecisionPanel from './decision-panel.svelte';
	import DreierResultSheet from './dreier-result-sheet.svelte';
	import DreierScoreChip from './dreier-score-chip.svelte';
	import DreierScoreSheet from './dreier-score-sheet.svelte';
	import DreierStatus from './dreier-status.svelte';
	import DreierTalon from './dreier-talon.svelte';
	import DreierTricks from './dreier-tricks.svelte';
	import RulesSheet from './rules-sheet.svelte';
	import SeatArea from './seat-area.svelte';
	import SpeechBubble from './speech-bubble.svelte';
	import TriangleTrick from './triangle-trick.svelte';

	let {
		game,
		settings,
		onsettings,
		onleave,
		onagain,
		onchangesetup
	}: {
		game: DreierGame;
		settings: PracticeSettings;
		onsettings: (settings: PracticeSettings) => void;
		onleave: () => void;
		onagain: () => void;
		onchangesetup: () => void;
	} = $props();

	const flights = createFlights();
	const anchors = createAnchors();
	// Directives need a plain identifier.
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	let sheet = $state<'settings' | 'resign' | 'tricks' | 'rules' | null>(null);
	let rulesAnchor = $state<ContractId | null>(null);

	const LEVEL_NAMES: Record<Level, string> = {
		leicht: 'Leicht',
		mittel: 'Mittel',
		schwer: 'Schwer'
	};
	const MODE_NAMES: Record<MatchMode, string> = { bummerl: 'Bummal', single: 'Einzelspiel' };

	const match = $derived(game.match);
	const view = $derived(game.view);
	const deck = $derived(match.deck);
	const decision = $derived(game.decision);
	const subtitle = $derived(`${LEVEL_NAMES[match.level]} · ${MODE_NAMES[match.mode]}`);
	const panelShown = $derived(
		decision === 'trump' || decision === 'bid' || (decision === 'raise' && game.raiseOpen)
	);
	const pairNames = $derived(`${rankName(deck, 'K')} oder ${rankName(deck, 'O')}`);
	const thinker = $derived(game.thinking ? SEAT_NAMES[game.thinking] : '');

	const slotText = $derived.by(() => {
		if (game.dealing) return 'Karten werden gegeben';
		if (game.phase !== 'play' || game.reveal) return '';
		switch (decision) {
			case 'play':
				if (game.announceSuit) return `${pairNames} spielen`;
				return game.table.length === 0 ? 'Du spielst aus' : 'Du bist dran';
			case 'discard':
				return 'Zwei Karten weglegen';
			case 'talon':
				return 'Talon nehmen?';
			case 'raise':
				return 'Spielen oder erhöhen?';
			case 'kontra':
				return 'Kontra geben?';
			case 're':
				return 'Re geben?';
		}
		// A computer's turn: named from the game itself, so the hint stays while a call is shown.
		const turn = match.current.turn;
		if (turn !== 'franz' && turn !== 'resi') return '';
		const name = SEAT_NAMES[turn];
		switch (match.current.phase) {
			case 'trump':
				return `${name} wählt Atout`;
			case 'discard':
				return `${name} legt weg`;
			case 'play':
				return match.current.trick.length === 0 ? `${name} spielt aus` : '';
			default:
				return game.thinking ? `${name} überlegt` : `${name} ist dran`;
		}
	});

	const caption = $derived.by(() => {
		if (game.phase !== 'play' || game.dealing || view.phase !== 'play') return '';
		if (game.taker)
			return game.taker === 'player' ? 'Dein Stich' : `Stich für ${SEAT_NAMES[game.taker]}`;
		if (game.thinking && game.table.length > 0) return `${thinker} überlegt`;
		return '';
	});

	const hint = $derived.by(() => {
		if (game.phase !== 'play') return '';
		if (game.dealing) return 'Karten werden gegeben …';
		if (game.thinking) return `${thinker} überlegt …`;
		if (decision !== 'play') return '';
		if (game.table.length === 0) return 'Tippe auf eine Karte, um auszuspielen.';
		return view.contractTrump
			? 'Farbe bekennen und höher spielen, wenn du kannst; sonst stechen.'
			: 'Farbe bekennen und höher spielen, wenn du kannst.';
	});

	function openRules(contract: ContractId | null = null) {
		rulesAnchor = contract;
		sheet = 'rules';
	}

	function isTyping(target: EventTarget | null): boolean {
		return target instanceof HTMLElement && target.closest('input, textarea, select') !== null;
	}

	function onkeydown(event: KeyboardEvent) {
		unlockSound();
		if (event.defaultPrevented || isTyping(event.target)) return;
		const command = commandForKey(event, 8);
		if (!command || sheet !== null) return;
		const onButton = event.target instanceof HTMLButtonElement;
		if (game.phase !== 'play') {
			// The result sheet's focused button handles Enter natively.
			if (command.type === 'continue' && !onButton && game.phase === 'result') {
				event.preventDefault();
				game.next();
			}
			return;
		}
		switch (command.type) {
			case 'continue':
				if (onButton) return;
				event.preventDefault();
				game.primary();
				break;
			case 'play':
				event.preventDefault();
				game.tapIndex(command.index);
				break;
			case 'announce':
				event.preventDefault();
				game.cycleAnnounce();
				break;
			case 'cancel':
				event.preventDefault();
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

<div class="table-root" class:deciding={panelShown}>
	<div class="bar">
		<TableTopBar
			title="Gegen Franz und Resi"
			{subtitle}
			canResign={match.winners === null}
			onclose={onleave}
			onresign={() => (sheet = 'resign')}
			onsettings={() => (sheet = 'settings')}
		/>
	</div>

	<div class="main">
		<section class="table" aria-label="Spieltisch">
			<div class="strip"><DreierScoreChip {match} /></div>

			<div class="seats">
				{#each ['franz', 'resi'] as const as seat (seat)}
					<SeatArea
						{seat}
						{view}
						{deck}
						thinking={game.thinking === seat}
						bubble={game.bubbles[seat]}
						flash={game.flash}
						{flights}
						{anchors}
						ontricks={() => (sheet = 'tricks')}
					/>
				{/each}
			</div>

			<div class="banner" use:mark={'banner'}>
				<ContractBanner {view} {deck} pulse={game.bannerPulse} />
			</div>

			<div class="center">
				{#if panelShown}
					<DecisionPanel {game} {deck} onrules={openRules} />
				{:else}
					<DreierTalon {view} {deck} turnUpCard={game.turnUpCard} {flights} {anchors} />
					<TriangleTrick
						table={game.table}
						{deck}
						trickWinner={game.trickWinner}
						taker={game.taker}
						{slotText}
						slotAtPlayer={decision === 'play' && game.table.length > 0}
						{caption}
						highlight={decision !== null}
						reveal={game.reveal}
						{flights}
						{anchors}
					/>
				{/if}
				<CallOut callout={game.callout} {deck} {anchors} onskip={() => game.skipCallout()} />
			</div>

			<div class="controls">
				<div class="status">
					<!-- Your call shows as a callout first; the bubble keeps it once the callout has gone. -->
					{#if game.bubbles.player && game.callout?.seat !== 'player'}
						<div class="own-bubble"><SpeechBubble bubble={game.bubbles.player} tail="down" /></div>
					{/if}
					<DreierStatus
						{view}
						{deck}
						flash={game.flash}
						{anchors}
						ontricks={() => (sheet = 'tricks')}
					/>
				</div>

				<div class="actions">
					<ActionRow {game} {deck} {hint} />
				</div>
			</div>

			<div class="hand">
				<PlayerHand
					hand={game.hand}
					{deck}
					playable={game.playable}
					yourTurn={(decision === 'play' || decision === 'discard') &&
						!(decision === 'discard' && game.discardPick.length >= 2)}
					announcing={game.announceSuit !== null}
					selected={game.picked}
					fresh={game.freshKeys}
					picking={decision === 'discard'}
					fit
					{flights}
					{anchors}
					onplay={(card) => game.tap(card)}
					onreorder={(from, to) => game.reorder(from, to)}
				/>
			</div>
		</section>

		<aside class="panel" aria-label="Spielstand">
			<DreierScoreSheet {match} />
		</aside>
	</div>

	<p class="sr-only" aria-live="polite" aria-atomic="true">{game.message}</p>
</div>

<SettingsSheet
	open={sheet === 'settings'}
	{settings}
	onchange={onsettings}
	onclose={() => (sheet = null)}
	onrules={() => openRules()}
/>
<ResignSheet open={sheet === 'resign'} onconfirm={resign} onclose={() => (sheet = null)} />
<Sheet open={sheet === 'tricks'} title="Stiche" xwide onclose={() => (sheet = null)}>
	<DreierTricks {match} {view} />
</Sheet>
<RulesSheet open={sheet === 'rules'} anchor={rulesAnchor} onclose={() => (sheet = null)} />
<DreierResultSheet
	{match}
	open={sheet === null && game.phase !== 'play'}
	onnext={() => game.next()}
	{onagain}
	onsettings={onchangesetup}
/>

<style>
	.table-root {
		/*
		 * One size for every card on the table: your hand, both opponents' hands, talon and trick. It
		 * is the largest size at which six overlapping cards (and both opponents' fans side by side)
		 * fit the width (--fit-w), and the opponents' fans, the middle row and your hand fit the
		 * height next to the controls (--chrome, set per layout, plus the keyboard hints where they
		 * show). The middle row (talon and trick triangle) takes 2.45 card widths; of the hands,
		 * --opp-show and --hand-show card widths are visible (all 1.6 of a card, or less on short
		 * screens, where they run off the edges).
		 */
		--fit-w: calc((100vw - 32px) / 4.9);
		--chrome: 340px;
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
					(var(--opp-show) + var(--hand-show) + 2.45)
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

	.seats {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-top: 8px;
	}

	.banner {
		position: relative;
		z-index: 1;
		margin-top: 8px;
	}

	.center {
		position: relative;
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: clamp(14px, 6vw, 64px);
		min-height: 0;
		padding-top: 4px;
	}

	/* A decision panel takes the banner's place too; its header names the trump instead. */
	.deciding .banner {
		display: none;
	}

	.deciding .center {
		align-items: stretch;
		padding-top: 8px;
	}

	/* Points and actions are rows of the table; landscape stacks them in the right column. */
	.controls {
		display: contents;
	}

	/* The points row spans the width of your hand: points left, "Stiche" right. */
	.status {
		position: relative;
		width: min(100%, max(320px, calc(var(--card-w) * 5)));
		margin: 0 auto 8px;
	}

	/* While a decision panel fills the middle, the points row gives it room. */
	.deciding .status {
		display: none;
	}

	.own-bubble {
		position: absolute;
		top: -6px;
		left: 50%;
		width: 0;
		height: 0;
	}

	.actions {
		margin-bottom: 2px;
	}

	.hand {
		position: relative;
		z-index: 2;
	}

	.panel {
		display: none;
	}

	/* Short phones (e.g. 320 × 568): tighter spacing. */
	@media (max-height: 700px) and (aspect-ratio < 5/4) {
		.strip {
			margin-top: 2px;
		}

		.seats {
			margin-top: 4px;
		}

		.banner {
			margin-top: 4px;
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
			--fit-w: calc((100vw - 282px) / 4.9);
			--chrome: 120px;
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
			grid-template-rows: auto auto minmax(0, 1fr) auto;
			column-gap: 18px;
			padding-top: max(6px, env(safe-area-inset-top));
			padding-bottom: 0;
		}

		.strip {
			grid-column: 2;
			grid-row: 1;
			align-items: flex-start;
			margin-top: 54px;
		}

		.strip :global(.chip) {
			gap: 5px;
			padding-right: 10px;
		}

		.strip :global(.tag) {
			display: none;
		}

		.strip :global(.chip) {
			padding-left: 12px;
		}

		/* The fans sit between the close button and the buttons on the right. */
		.seats {
			grid-column: 1;
			grid-row: 1;
			margin-top: calc(-1 * max(6px, env(safe-area-inset-top)));
			padding-inline: 52px 0;
		}

		.banner {
			grid-column: 1;
			grid-row: 2;
			margin-top: 4px;
		}

		.center {
			grid-column: 1;
			grid-row: 3;
		}

		/* A decision panel also takes the banner's row; its header names the trump instead. */
		.deciding .center {
			grid-row: 2 / 4;
			padding-top: 6px;
		}

		/*
		 * Spans the rows below the chip, so a tall stack of buttons never squeezes the card rows. The
		 * points sit centred in the space above the buttons.
		 */
		.controls {
			display: flex;
			flex-direction: column;
			gap: 10px;
			grid-column: 2;
			grid-row: 2 / 5;
			min-height: 0;
		}

		.status {
			width: auto;
			margin: auto 0;
		}

		.deciding .status {
			display: block;
			visibility: hidden;
		}

		.status :global(.status) {
			flex-direction: column;
			align-items: stretch;
			gap: 10px;
		}

		.status :global(.points),
		.status :global(.position) {
			justify-content: center;
			text-align: center;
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

		.actions :global(.actions > *) {
			flex: none;
			max-width: none;
			min-height: 44px;
		}

		.actions :global(.actions.solo > .tbtn) {
			min-width: 0;
		}

		.hand {
			grid-column: 1;
			grid-row: 4;
			height: calc(var(--card-w) * var(--hand-show) + 6px);
		}

		/* The buttons sit in the right-hand column, so picked cards may rise into the trick row. */
		.hand :global(.hand),
		.hand :global(.hand.picking) {
			margin-bottom: 0;
			padding-top: 4px;
		}

		.center :global(.caption) {
			margin-top: 6px;
		}
	}

	/* Upright unfolded Duo and tablets: the phone layout with more room. */
	@media (min-width: 600px) and (aspect-ratio < 5/4) {
		.table-root {
			--fit-w: calc((100vw - 56px) / 4.9);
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
		.seats {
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

		.actions :global(.tbtn),
		.actions :global(.toggle) {
			min-height: 44px;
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

	/*
	 * Between the close and the flag button there is room for the scores only, so the chip starts
	 * right after the close button.
	 */
	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) and (min-width: 360px) and (max-width: 559px) {
		.strip :global(.tag) {
			display: none;
		}

		.strip :global(.chip) {
			gap: 4px;
			padding: 4px 10px;
		}

		.strip :global(.num) {
			font-size: 19px;
		}

		.strip :global(small) {
			font-size: 10px;
			letter-spacing: 0.03em;
		}
	}

	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) and (min-width: 360px) and (max-width: 479px) {
		.strip {
			left: calc(max(8px, env(safe-area-inset-left)) + 50px);
			translate: none;
		}
	}

	/*
	 * With two opponents there is less height to spare than at the two-player table, so on all of
	 * these screens the opponents' cards show only their lower part, fading in under the top bar,
	 * and your hand runs off the bottom edge.
	 */
	@media (aspect-ratio < 5/4) and (min-aspect-ratio: 1/2) and (max-height: 1000px) {
		.table-root {
			--chrome: 260px;
			--opp-show: 1;
			--hand-show: 1.3;
			--who-order: 1;
			--opp-mask: linear-gradient(to bottom, transparent, #000 45%);
		}

		.seats {
			margin-top: 0;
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
			--chrome: 301px;
		}
	}

	/* "Gegen Franz und Resi" fits between the buttons only a little smaller. */
	@media (max-width: 359px) {
		.bar :global(h1) {
			font-size: 13px;
		}
	}

	/*
	 * Landscape tablets and desktop: table plus a side panel with the paper score sheet. The height
	 * sets the card size.
	 */
	@media (min-width: 860px) and (min-height: 760px) and (min-aspect-ratio: 5/4) {
		.table-root {
			--fit-w: 100vw;
			--chrome: 308px;
			--gutter: 28px;
			--panel-w: clamp(260px, 27vw, 340px);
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

		.seats {
			width: min(100%, calc(var(--card-w) * 7));
			margin-inline: auto;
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
