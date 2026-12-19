<script lang="ts">
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import { CONTRACTS, SEAT_NAMES, type ContractId } from '$lib/dreier';
	import { bidValue, contractLabel, trumpSuits } from '$lib/practice/dreier-actions';
	import type { DreierGame } from '$lib/practice/dreier-game.svelte';
	import { suitName, type DeckStyle } from '$lib/schnapsen/cards';
	import ContractTiles, { type ContractTile } from './contract-tiles.svelte';

	/**
	 * The middle of the table while you decide: the four suits to name as trump, every contract you
	 * may announce, or the contracts you may raise to. The buttons that confirm sit in the action row.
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
	const highest = $derived(
		view.highestBid
			? `${contractLabel(view.highestBid.contract, view.highestBid.withoutTalon)} (${SEAT_NAMES[view.highestBid.seat]})`
			: null
	);
</script>

{#if mode}
	<section class="panel" aria-labelledby="decision-title">
		{#if mode === 'trump'}
			<header>
				<h2 id="decision-title">Atout wählen</h2>
				<p>Du bist Vorhand und siehst deine ersten drei Karten.</p>
			</header>
			<div class="suits">
				{#each trumpSuits(view) as suit (suit)}
					<button type="button" class="suit" onclick={() => game.chooseTrump(suit)}>
						<SuitIcon {suit} {deck} size={30} />
						<span>{suitName(deck, suit)}</span>
					</button>
				{/each}
			</div>
		{:else if mode === 'bid'}
			<header>
				<h2 id="decision-title">Dein Gebot</h2>
				<p>
					{#if view.trump}<span class="atout"
							>Atout {suitName(deck, view.trump)}{view.turnedUp ? ' (aufgeschlagen)' : ''} ·</span
						>{/if}
					{#if highest}Höchstes Gebot: {highest}{:else if view.role === 'vorhand'}Sagen alle weiter,
						spielst du das Normalspiel.{:else}Noch kein Gebot.{/if}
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
			<header>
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
	.panel {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: 100%;
		max-width: 620px;
		max-height: 100%;
		margin: 0 auto;
		padding: 2px 2px 8px;
		overflow: auto;
		overscroll-behavior: contain;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 2px 10px;
		padding: 0 2px;
	}

	h2 {
		margin: 0;
		font-family: var(--font-serif);
		font-size: 20px;
		font-weight: 600;
		line-height: 1.15;
		color: var(--cream);
	}

	header p {
		margin: 0;
		font-size: 12.5px;
		font-weight: 650;
		line-height: 1.3;
		color: var(--felt-text);
	}

	/* Phones under 360px: the panel uses the gutters too, and its title is for screen readers. */
	@media (max-width: 359px) {
		.panel {
			width: calc(100% + 16px);
			max-width: none;
			margin-inline: -8px;
		}

		h2 {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	.suits {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 7px;
	}

	.suit {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 5px;
		min-height: 70px;
		padding: 8px 4px;
		border: 0;
		border-radius: 15px;
		background: var(--paper);
		box-shadow:
			0 3px 0 var(--paper-edge),
			0 8px 18px rgb(0 0 0 / 0.2);
		color: var(--ink);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
		touch-action: manipulation;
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
</style>
