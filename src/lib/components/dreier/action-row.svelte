<script lang="ts">
	import { GalleryHorizontal } from '@lucide/svelte';
	import KeyHint from '$lib/components/practice/key-hint.svelte';
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import TableButton from '$lib/components/practice/table-button.svelte';
	import { CONTRACTS } from '$lib/dreier';
	import {
		bidAction,
		canRedeal,
		canTurnUp,
		contractLabel,
		discardAction,
		offersWithoutTalon
	} from '$lib/practice/dreier-actions';
	import type { DreierGame } from '$lib/practice/dreier-game.svelte';
	import { suitName, type DeckStyle } from '$lib/schnapsen/cards';

	/** The buttons for the decision at hand; a short hint when there is nothing to do. */
	let { game, deck, hint }: { game: DreierGame; deck: DeckStyle; hint: string } = $props();

	const view = $derived(game.view);
	const decision = $derived(game.decision);
	const contractName = $derived(view.contract ? CONTRACTS[view.contract].name : '');
	const bidReady = $derived(
		game.bidPick !== null && bidAction(game.bidChoices, game.bidPick, game.withoutTalon) !== null
	);
	const switchable = $derived(offersWithoutTalon(game.bidChoices));
	const discardReady = $derived(discardAction(view, game.discardPick) !== null);
	const count = $derived.by(() => {
		switch (decision) {
			case 'trump':
				return canRedeal(view) ? 2 : 1;
			case 'bid':
				return switchable ? 2 : 1;
			case 'discard':
				return 1;
			case 'play':
				return game.announcements.length + (game.claimable ? 1 : 0);
			case null:
				return 0;
			default:
				return 2;
		}
	});
</script>

<div class="actions" class:solo={count === 1} class:many={count > 3}>
	{#if decision === 'trump'}
		{#if canTurnUp(view)}
			<TableButton variant="paper" onclick={() => game.turnUp()}>Aufschlagen</TableButton>
		{/if}
		{#if canRedeal(view)}
			<TableButton variant="paper" onclick={() => game.redeal()}>Neu geben</TableButton>
		{/if}
	{:else if decision === 'bid'}
		{#if switchable}
			<button
				type="button"
				class="toggle"
				role="switch"
				aria-checked={game.withoutTalon}
				onclick={() => game.setWithoutTalon(!game.withoutTalon)}
			>
				<span class="track" aria-hidden="true"><span class="thumb"></span></span>
				<span>ohne Talon <small>(+1)</small></span>
			</button>
		{/if}
		{#if bidReady && game.bidPick}
			<TableButton variant="primary" class="wide" onclick={() => game.bid()}>
				<span>{contractLabel(game.bidPick, game.withoutTalon)} ansagen</span>
				<KeyHint key="Enter" />
			</TableButton>
		{:else}
			<TableButton variant="primary" class="wide" onclick={() => game.pass()}>
				<span>Weiter</span>
				<KeyHint key="Enter" />
			</TableButton>
		{/if}
	{:else if decision === 'talon'}
		<TableButton variant="primary" onclick={() => game.takeTalon()}>Talon aufnehmen</TableButton>
		<TableButton variant="paper" onclick={() => game.skipTalon()}>
			<span>Ohne Talon spielen <small>(+1)</small></span>
		</TableButton>
	{:else if decision === 'discard'}
		<TableButton
			variant="primary"
			class="wide"
			disabled={!discardReady}
			onclick={() => game.discard()}
		>
			<span>Weglegen ({game.discardPick.length}{discardReady ? '' : '/2'})</span>
			<KeyHint key="Enter" />
		</TableButton>
	{:else if decision === 'raise'}
		{#if game.raiseOpen}
			<TableButton variant="paper" onclick={() => game.closeRaise()}>Zurück</TableButton>
			<TableButton
				variant="primary"
				disabled={game.raisePick === null}
				onclick={() => game.raise()}
			>
				<span>{game.raisePick ? `Erhöhen: ${CONTRACTS[game.raisePick].name}` : 'Spiel wählen'}</span
				>
				<KeyHint key="Enter" />
			</TableButton>
		{:else}
			{#if game.raiseChoices.length > 0}
				<TableButton variant="paper" onclick={() => game.openRaise()}>Erhöhen …</TableButton>
			{/if}
			<TableButton variant="primary" onclick={() => game.keep()}>
				<span>Spielen: {contractName}</span>
				<KeyHint key="Enter" />
			</TableButton>
		{/if}
	{:else if decision === 'kontra' || decision === 're'}
		<TableButton
			variant="paper"
			onclick={() => (decision === 'kontra' ? game.kontra() : game.re())}
		>
			{decision === 'kontra' ? 'Kontra' : 'Re'} <small>(×{decision === 'kontra' ? 2 : 4})</small>
		</TableButton>
		<TableButton variant="primary" onclick={() => game.noDouble()}>
			<span>Weiter</span>
			<KeyHint key="Enter" />
		</TableButton>
	{:else if decision === 'play' && (game.announcements.length > 0 || game.claimable)}
		{#if game.claimable}
			<TableButton variant="paper" class="claim" onclick={() => game.claim()}>
				<GalleryHorizontal size={17} strokeWidth={2.2} />
				<span>Auflegen</span>
			</TableButton>
		{/if}
		{#each game.announcements as option (option.suit)}
			{@const active = game.announceSuit === option.suit}
			<TableButton
				variant="primary"
				class={active ? 'announce active' : 'announce'}
				aria-pressed={active}
				aria-label="{option.points} in {suitName(deck, option.suit)} ansagen"
				onclick={() => game.toggleAnnounce(option.suit)}
			>
				<span class="sign"><SuitIcon suit={option.suit} {deck} size={15} /></span>
				<span>{option.points} ansagen</span>
				<KeyHint key="A" />
			</TableButton>
		{/each}
	{:else}
		<p class="hint">{hint}</p>
	{/if}
</div>

<style>
	.actions {
		display: flex;
		justify-content: center;
		gap: 7px;
		min-height: 50px;
	}

	.actions > :global(.tbtn) {
		flex: 1 1 0;
		min-width: 0;
		max-width: 62%;
		padding-inline: 8px;
		font-size: clamp(13px, 3.7vw, 15px);
	}

	.actions > :global(.tbtn.wide) {
		flex-grow: 1.6;
	}

	.actions.solo > :global(.tbtn) {
		flex: 0 1 auto;
		min-width: min(100%, max(calc((100% - 14px) / 2), 180px));
	}

	.actions.many {
		gap: 5px;
	}

	.actions.many > :global(.tbtn) {
		padding-inline: 6px;
		font-size: 13px;
	}

	.actions small {
		font-size: 0.82em;
		font-weight: 650;
		opacity: 0.75;
	}

	.hint {
		flex: 1;
		display: grid;
		place-items: center;
		margin: 0;
		padding: 0 8px;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
		color: var(--felt-text);
	}

	.sign {
		display: grid;
		flex: none;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 999px;
		background: var(--card-cream);
	}

	.actions :global(.announce.active) {
		background: var(--orange-deep);
		box-shadow:
			0 0 0 2.5px var(--cream),
			0 8px 18px rgb(0 0 0 / 0.25);
	}

	/* "ohne Talon (+1)": a switch on the felt, as tall as the buttons. */
	.toggle {
		display: inline-flex;
		flex: 0 1 auto;
		align-items: center;
		gap: 9px;
		min-width: 0;
		min-height: 44px;
		padding: 0 14px 0 10px;
		border: 0;
		border-radius: 15px;
		background: rgb(255 255 255 / 0.08);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.17);
		color: var(--cream);
		font: inherit;
		font-size: clamp(13px, 3.7vw, 15px);
		font-weight: 700;
		line-height: 1.12;
		text-align: left;
		cursor: pointer;
		touch-action: manipulation;
	}

	.toggle[aria-checked='true'] {
		background: rgb(229 139 88 / 0.2);
		box-shadow: inset 0 0 0 1.5px var(--orange-soft);
	}

	.toggle:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	.track {
		position: relative;
		flex: none;
		width: 38px;
		height: 22px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.3);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.2);
		transition: background 160ms ease;
	}

	.thumb {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 999px;
		background: var(--cream);
		transition: transform 180ms cubic-bezier(0.3, 0.9, 0.3, 1);
	}

	.toggle[aria-checked='true'] .track {
		background: var(--orange);
	}

	.toggle[aria-checked='true'] .thumb {
		transform: translateX(16px);
	}

	@media (prefers-reduced-motion: reduce) {
		.track,
		.thumb {
			transition: none;
		}
	}
</style>
