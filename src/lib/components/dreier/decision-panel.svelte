<script lang="ts">
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import { CONTRACTS, ROLE_NAMES, SEAT_NAMES, type ContractId } from '$lib/dreier';
	import { bidValue, canTurnUp, contractLabel, trumpSuits } from '$lib/practice/dreier-actions';
	import type { DreierGame } from '$lib/practice/dreier-game.svelte';
	import { suitName, type DeckStyle } from '$lib/schnapsen/cards';
	import ContractTiles, { type ContractTile } from './contract-tiles.svelte';

	/**
	 * The middle of the table while you decide, in a framed box with a softly glowing rim (the whole
	 * table waits for you): the four suits to name as trump, every contract you may announce, or the
	 * contracts you may raise to. The buttons that confirm (and "Aufschlagen") sit in the action row.
	 */
	let {
		game,
		deck,
		onrules
	}: { game: DreierGame; deck: DeckStyle; onrules: (contract: ContractId) => void } = $props();

	const view = $derived(game.view);
	const mode = $derived.by(() => {
		if (game.decision === 'trump') return 'trump';
		if (game.decision === 'bid') return 'bid';
		if (game.decision === 'raise' && game.raiseOpen) return 'raise';
		return null;
	});

	const bidTiles = $derived<ContractTile[]>(
		game.bidChoices.map((choice) => {
			// A contract that may only be announced ohne Talon shows that value and a note.
			const onlyWithoutTalon = !choice.withTalon;
			return {
				contract: choice.contract,
				name: choice.name,
				value: bidValue(choice, onlyWithoutTalon || game.withoutTalon),
				onlyWithoutTalon
			};
		})
	);
	const raiseTiles = $derived<ContractTile[]>(
		game.raiseChoices.map((contract) => ({
			contract,
			name: CONTRACTS[contract].name,
			value: CONTRACTS[contract].value
		}))
	);
	const trumpNote = $derived(
		`Du siehst erst drei deiner Karten.${canTurnUp(view) ? ' Oder schlag unten auf.' : ''}`
	);
	const highest = $derived(
		view.highestBid
			? `${contractLabel(view.highestBid.contract, view.highestBid.withoutTalon)} (${SEAT_NAMES[view.highestBid.seat]})`
			: null
	);
	/** Svelte action: marks the box `more` while it can scroll further down, which fades its foot. */
	function scrollHint(node: HTMLElement) {
		const update = () =>
			node.classList.toggle('more', node.scrollTop + node.clientHeight < node.scrollHeight - 4);
		const observer = new ResizeObserver(update);
		observer.observe(node);
		for (const child of node.children) observer.observe(child);
		node.addEventListener('scroll', update, { passive: true });
		update();
		return {
			destroy() {
				observer.disconnect();
				node.removeEventListener('scroll', update);
			}
		};
	}

	const bidNote = $derived.by(() => {
		if (highest) return `Höchstes Gebot: ${highest}`;
		if (view.role === 'vorhand') return 'Sagen alle weiter, spielst du das Normalspiel.';
		return 'Noch kein Gebot.';
	});
</script>

{#if mode}
	<section class="panel {mode}" aria-labelledby="decision-title" use:scrollHint>
		{#if mode === 'trump'}
			<header class="ask">
				<span class="eyebrow">Du bist Vorhand</span>
				<h2 id="decision-title">Wähle Atout</h2>
				<p>{trumpNote}</p>
			</header>
			<div class="suits">
				{#each trumpSuits(view) as suit, i (suit)}
					<button type="button" class="suit" style:--i={i} onclick={() => game.chooseTrump(suit)}>
						<SuitIcon {suit} {deck} size={46} />
						<span>{suitName(deck, suit)}</span>
					</button>
				{/each}
			</div>
		{:else if mode === 'bid'}
			<header class="ask">
				<span class="eyebrow">Du bist {ROLE_NAMES[view.role]}</span>
				<h2 id="decision-title">Was sagst du an?</h2>
				<p class="info">
					{#if view.trump}
						<span class="atout">
							<SuitIcon suit={view.trump} {deck} size={14} />
							Atout {suitName(deck, view.trump)}{view.turnedUp ? ' (aufgeschlagen)' : ''}
						</span>
					{/if}
					<span>{bidNote}</span>
				</p>
			</header>
			<ContractTiles
				tiles={bidTiles}
				picked={game.bidPick}
				label="Spiele, die du ansagen kannst"
				onpick={(contract) => game.pickBid(contract)}
				oninfo={onrules}
			/>
		{:else}
			<header class="ask">
				<span class="eyebrow">Nach dem Talon</span>
				<h2 id="decision-title">Erhöhen auf</h2>
				<p>
					Du spielst {view.contract ? CONTRACTS[view.contract].name : ''}. Ein höheres Spiel gilt
					mit Talon.
				</p>
			</header>
			<ContractTiles
				tiles={raiseTiles}
				picked={game.raisePick}
				label="Spiele, auf die du erhöhen kannst"
				onpick={(contract) => game.pickRaise(contract)}
				oninfo={onrules}
			/>
		{/if}
	</section>
{/if}

<style>
	/*
	 * A framed, glowing box in the middle of the table, vertically centred. When its content is
	 * taller than the room (many contracts on a small phone), the box keeps that height and scrolls.
	 */
	.panel {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: 12px;
		align-self: center;
		width: 100%;
		max-width: 620px;
		max-height: 100%;
		margin: 0 auto;
		padding: 14px 12px;
		border: 1.5px solid rgb(238 154 105 / 0.55);
		border-radius: 24px;
		background: rgb(0 0 0 / 0.22);
		overflow: auto;
		overscroll-behavior: contain;
		animation:
			panel-in 380ms cubic-bezier(0.2, 0.9, 0.3, 1.15) backwards,
			glow 2.4s ease-in-out 400ms infinite;
	}

	.panel.trump {
		gap: 14px;
		max-width: 480px;
		padding: 16px 14px 18px;
	}

	.ask {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3px;
		padding: 0 4px;
		text-align: center;
	}

	.eyebrow {
		color: var(--orange-soft);
		font-size: 12px;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	h2 {
		margin: 0;
		font-family: var(--font-serif);
		font-size: clamp(23px, 7cqi, 30px);
		font-weight: 600;
		line-height: 1.12;
		color: var(--cream);
	}

	.trump h2 {
		font-size: clamp(26px, 8cqi, 34px);
	}

	.ask p {
		margin: 0;
		font-size: 13px;
		font-weight: 650;
		line-height: 1.3;
		color: var(--felt-text);
	}

	.info {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 4px 8px;
	}

	.atout {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 2px 9px 2px 7px;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.12);
		color: var(--cream);
		white-space: nowrap;
	}

	/* While the box can scroll further, its foot fades out: there is more below. */
	.panel:global(.more) {
		-webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent);
		mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent);
	}

	/*
	 * Small phones and short landscape screens: every line counts, so the box is compact and the
	 * contracts start right under the note (the title is for screen readers). Under 360px the box
	 * also uses the gutters.
	 */
	@media (max-width: 359px), (max-height: 520px) {
		.panel:not(.trump) {
			gap: 7px;
			padding: 8px 6px;
			border-radius: 18px;
		}

		.panel:not(.trump) .eyebrow {
			display: none;
		}

		.panel:not(.trump) h2 {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}

		.panel:not(.trump) .ask p {
			font-size: 12px;
		}
	}

	@media (max-width: 359px) {
		.panel:not(.trump) {
			width: calc(100% + 16px);
			max-width: none;
			margin-inline: -8px;
		}
	}

	.suits {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(7px, 2.5cqi, 12px);
	}

	.suit {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: clamp(92px, 28cqi, 128px);
		padding: 10px 4px;
		border: 0;
		border-radius: 16px;
		background: var(--paper);
		box-shadow:
			0 3px 0 var(--paper-edge),
			0 10px 22px rgb(0 0 0 / 0.28);
		color: var(--ink);
		font: inherit;
		font-size: clamp(14px, 5cqi, 16px);
		font-weight: 750;
		cursor: pointer;
		touch-action: manipulation;
		animation: deal 420ms cubic-bezier(0.2, 0.9, 0.3, 1.2) backwards;
		animation-delay: calc(140ms + var(--i) * 70ms);
	}

	.suit:active {
		transform: translateY(2px);
		box-shadow: 0 1px 0 var(--paper-edge);
	}

	.suit:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 3px;
	}

	@media (hover: hover) and (pointer: fine) {
		.suit:hover {
			background: var(--paper-hover);
		}
	}

	/* Short landscape screens: the trump box has to fit between the fans and your hand. */
	@media (max-height: 520px) {
		.panel.trump {
			gap: 10px;
			padding: 10px 12px 12px;
		}

		.trump h2 {
			font-size: 24px;
		}

		.trump .ask p {
			display: none;
		}

		.suit {
			gap: 4px;
			min-height: 76px;
			padding: 6px 4px;
		}

		.suit :global(svg) {
			width: 36px;
			height: 36px;
		}
	}

	@keyframes panel-in {
		from {
			opacity: 0;
			transform: scale(0.92);
		}
	}

	@keyframes glow {
		0%,
		100% {
			border-color: rgb(238 154 105 / 0.55);
			box-shadow: 0 0 0 0 rgb(238 154 105 / 0);
		}
		50% {
			border-color: rgb(238 154 105 / 0.95);
			box-shadow: 0 0 26px 2px rgb(238 154 105 / 0.3);
		}
	}

	@keyframes deal {
		from {
			opacity: 0;
			transform: translateY(14px) scale(0.92);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.panel {
			border-color: rgb(238 154 105 / 0.8);
			animation: none;
		}

		.suit {
			animation: none;
		}
	}
</style>
