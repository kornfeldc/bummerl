<script lang="ts">
	import { Layers } from '@lucide/svelte';
	import { tricksLabel } from '$lib/practice/ledger';
	import type { Anchors } from '$lib/practice/motion';
	import type { AnnouncementFlash } from '$lib/practice/practice-game.svelte';
	import { suitName, type DeckStyle } from '$lib/schnapsen/cards';
	import type { SeatView } from '$lib/schnapsen/view';
	import SuitIcon from './suit-icon.svelte';

	/** The player's Augen and tricks ("34 Augen · 3 Stiche"), own announcements and "Stiche". */
	let {
		view,
		deck,
		flash,
		anchors,
		ontricks
	}: {
		view: SeatView;
		deck: DeckStyle;
		flash: AnnouncementFlash | null;
		anchors: Anchors;
		ontricks: () => void;
	} = $props();

	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const score = $derived(view.score);
</script>

<div class="status">
	<div class="points">
		<b>{score.total}</b>
		<span class="label">Augen · {tricksLabel(score.tricks)}</span>
		{#each view.announcements as announcement, i (i)}
			<span
				class="ann"
				class:pending={!announcement.counted}
				title={announcement.counted ? undefined : 'Zählt ab deinem ersten Stich'}
			>
				<SuitIcon suit={announcement.suit} {deck} size={13} />
				{#if announcement.counted}{announcement.points}{:else}+{announcement.points} offen{/if}
				<span class="sr-only">
					in {suitName(deck, announcement.suit)}{announcement.counted
						? ''
						: ', zählt ab deinem ersten Stich'}
				</span>
			</span>
		{/each}
		{#if flash?.seat === 'player'}
			<span class="burst" aria-hidden="true">{flash.points}!</span>
		{/if}
	</div>
	<button type="button" class="tricks-btn" use:mark={'player-tricks'} onclick={ontricks}>
		<Layers size={17} strokeWidth={2.1} />
		Stiche
	</button>
</div>

<style>
	.status {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}

	.points {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 8px;
		min-width: 0;
		color: var(--cream);
	}

	b {
		font-family: var(--font-serif);
		font-variant-numeric: lining-nums tabular-nums;
		font-size: 30px;
		font-weight: 600;
		line-height: 1;
	}

	.label {
		font-size: 12.5px;
		font-weight: 700;
		color: var(--felt-text);
	}

	.ann {
		display: inline-flex;
		align-self: center;
		align-items: center;
		gap: 4px;
		padding: 3px 8px 3px 6px;
		border-radius: 999px;
		background: var(--paper);
		color: var(--ink);
		font-size: 12px;
		font-weight: 750;
		white-space: nowrap;
	}

	.ann.pending {
		background: transparent;
		color: var(--cream);
		outline: 1.5px dashed rgb(255 250 242 / 0.6);
		outline-offset: -1.5px;
	}

	.burst {
		position: absolute;
		left: 0;
		top: -34px;
		padding: 5px 11px;
		border-radius: 999px;
		background: var(--orange);
		color: var(--on-orange);
		font-family: var(--font-serif);
		font-size: 19px;
		font-weight: 700;
		box-shadow: 0 6px 16px rgb(0 0 0 / 0.3);
		animation: rise 700ms ease-out both;
		pointer-events: none;
	}

	@keyframes rise {
		from {
			transform: translateY(12px) scale(0.6);
			opacity: 0;
		}
		30% {
			transform: none;
			opacity: 1;
		}
	}

	.tricks-btn {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 7px;
		min-height: 44px;
		padding: 0 15px;
		border: 0;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.08);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.17);
		color: var(--cream);
		font: inherit;
		font-size: 14px;
		font-weight: 650;
		cursor: pointer;
		touch-action: manipulation;
	}

	.tricks-btn:active {
		background: rgb(255 255 255 / 0.16);
	}

	.tricks-btn:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	@media (hover: hover) and (pointer: fine) {
		.tricks-btn:hover {
			background: rgb(255 255 255 / 0.14);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.burst {
			animation: none;
		}
	}
</style>
