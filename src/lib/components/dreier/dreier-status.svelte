<script lang="ts">
	import { Layers } from '@lucide/svelte';
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import { ROLE_NAMES, SEAT_NAMES, type SeatView } from '$lib/dreier';
	import type { SeatFlash } from '$lib/practice/dreier-game.svelte';
	import { tricksLabel } from '$lib/practice/ledger';
	import type { Anchors } from '$lib/practice/motion';
	import { suitName, type DeckStyle } from '$lib/schnapsen/cards';

	/**
	 * Your side's Augen and tricks ("34 Augen · 3 Stiche", combined with your partner when you
	 * defend), your 20/40 and the "Stiche" button. Before the contract is known: your position.
	 */
	let {
		view,
		deck,
		flash,
		anchors,
		ontricks
	}: {
		view: SeatView;
		deck: DeckStyle;
		flash: SeatFlash | null;
		anchors: Anchors;
		ontricks: () => void;
	} = $props();

	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const score = $derived(view.sideScore);
	const playing = $derived(view.phase === 'play' || view.phase === 'done');
	const position = $derived.by(() => {
		if (view.declarer === 'player') return 'Du spielst allein';
		if (view.partner) return `Du spielst mit ${SEAT_NAMES[view.partner]}`;
		return `Du bist ${ROLE_NAMES[view.role]}`;
	});
</script>

<div class="status">
	{#if playing && score}
		<div class="points">
			<b>{score.total}</b>
			<span class="label"
				>Augen · {tricksLabel(score.tricks)}{#if view.partner}<span class="with"
						>&nbsp;· mit {SEAT_NAMES[view.partner]}</span
					>{/if}</span
			>
			{#each view.announcements.player as announcement, i (i)}
				<span
					class="ann"
					class:pending={!announcement.counted}
					title={announcement.counted ? undefined : 'Zählt ab dem ersten Stich deiner Seite'}
				>
					<SuitIcon suit={announcement.suit} {deck} size={13} />
					{#if announcement.counted}{announcement.points}{:else}+{announcement.points} offen{/if}
					<span class="sr-only">
						in {suitName(deck, announcement.suit)}{announcement.counted
							? ''
							: ', zählt ab dem ersten Stich deiner Seite'}
					</span>
				</span>
			{/each}
			{#if flash?.seat === 'player'}
				<span class="burst" aria-hidden="true">{flash.points}!</span>
			{/if}
		</div>
	{:else}
		<p class="position">{position}</p>
	{/if}
	<button
		type="button"
		class="tricks-btn"
		class:gone={!playing}
		use:mark={'player-tricks'}
		onclick={ontricks}
	>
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
		min-height: 44px;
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

	/* "mit Franz" only where the row has room. */
	@media (max-width: 419px) {
		.with {
			display: none;
		}
	}

	.position {
		margin: 0;
		font-size: 13px;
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

	/* Before play the button keeps its place but is not shown. */
	.tricks-btn.gone {
		visibility: hidden;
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
