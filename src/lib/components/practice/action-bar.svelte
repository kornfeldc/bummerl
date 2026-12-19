<script lang="ts">
	import type { AnnounceOption } from '$lib/practice/actions';
	import { suitName, type DeckStyle, type Suit } from '$lib/schnapsen/cards';
	import KeyHint from './key-hint.svelte';
	import SuitIcon from './suit-icon.svelte';
	import TableButton from './table-button.svelte';

	/** Only the actions that are legal right now; a short hint when there is nothing to do. */
	let {
		deck,
		options,
		announceSuit,
		canExchange,
		canClose,
		closeArmed,
		hint,
		onannounce,
		onexchange,
		onclose
	}: {
		deck: DeckStyle;
		options: AnnounceOption[];
		announceSuit: Suit | null;
		canExchange: boolean;
		canClose: boolean;
		closeArmed: boolean;
		hint: string;
		onannounce: (suit: Suit) => void;
		onexchange: () => void;
		onclose: () => void;
	} = $props();

	const count = $derived(options.length + (canExchange ? 1 : 0) + (canClose ? 1 : 0));
</script>

<div class="actions" class:many={count > 3} class:solo={count === 1}>
	{#if count === 0}
		<p class="hint">{hint}</p>
	{/if}
	{#each options as option (option.suit)}
		{@const active = announceSuit === option.suit}
		<TableButton
			variant="primary"
			class={active ? 'announce active' : 'announce'}
			aria-pressed={active}
			aria-label="{option.points} in {suitName(deck, option.suit)} ansagen"
			onclick={() => onannounce(option.suit)}
		>
			<span class="sign"><SuitIcon suit={option.suit} {deck} size={15} /></span>
			<span>{option.points} ansagen</span>
			<KeyHint key="A" />
		</TableButton>
	{/each}
	{#if canExchange}
		<TableButton variant="paper" onclick={onexchange}>
			<span>Atout tauschen</span>
			<KeyHint key="T" />
		</TableButton>
	{/if}
	{#if canClose}
		<TableButton
			variant={closeArmed ? 'primary' : 'paper'}
			class={closeArmed ? 'armed' : ''}
			aria-label={closeArmed ? 'Zudrehen bestätigen' : 'Zudrehen'}
			onclick={onclose}
		>
			<span>{closeArmed ? 'Wirklich zudrehen?' : 'Zudrehen'}</span>
			<KeyHint key="Z" />
		</TableButton>
	{/if}
</div>

<style>
	.actions {
		display: flex;
		justify-content: center;
		gap: 7px;
		min-height: 50px;
	}

	/* Buttons share the row by their label length; a single one stays a third wide. */
	.actions > :global(.tbtn) {
		flex: 1 1 auto;
		max-width: 62%;
	}

	.actions.solo > :global(.tbtn) {
		flex: 0 1 auto;
		min-width: calc((100% - 14px) / 3);
	}

	.actions.many {
		gap: 5px;
	}

	.actions.many :global(.tbtn) {
		padding-inline: 6px;
		font-size: 13px;
	}

	.actions :global(.tbtn) {
		min-width: 0;
		padding-inline: 8px;
		font-size: clamp(12.5px, 3.6vw, 15px);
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

	.actions :global(.armed) {
		animation: nudge 360ms ease;
	}

	@keyframes nudge {
		30% {
			transform: translateX(-3px);
		}
		60% {
			transform: translateX(3px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.actions :global(.armed) {
			animation: none;
		}
	}
</style>
