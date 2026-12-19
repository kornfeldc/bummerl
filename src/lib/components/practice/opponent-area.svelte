<script lang="ts">
	import { Bot, Eye } from '@lucide/svelte';
	import { flip } from 'svelte/animate';
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import { tricksLabel } from '$lib/practice/ledger';
	import type { Anchors, FlightParams, Flights } from '$lib/practice/motion';
	import type { AnnouncementFlash } from '$lib/practice/practice-game.svelte';
	import { cardKey, suitName, type Card, type DeckStyle } from '$lib/schnapsen/cards';
	import type { SeatView } from '$lib/schnapsen/view';
	import SuitIcon from './suit-icon.svelte';

	/**
	 * The computer: trick count, announced pairs and its face-down hand. Once it has a trick, the
	 * count opens its first trick, which the player may always look at.
	 */
	let {
		view,
		deck,
		thinking,
		flash,
		flights,
		anchors,
		onfirsttrick
	}: {
		view: SeatView;
		deck: DeckStyle;
		thinking: boolean;
		flash: AnnouncementFlash | null;
		flights: Flights;
		anchors: Anchors;
		onfirsttrick: () => void;
	} = $props();

	// Local wrappers: directives need plain identifiers.
	const send = (node: Element, params: FlightParams) => flights.send(node, params);
	const receive = (node: Element, params: FlightParams) => flights.receive(node, params);
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const backs = $derived(Array.from({ length: view.opponentHandCount }, (_, i) => i));
	const pair = $derived<Card[]>(
		flash?.seat === 'computer'
			? [
					{ suit: flash.suit, rank: 'K' },
					{ suit: flash.suit, rank: 'O' }
				]
			: []
	);

	function fan(index: number, count: number): string {
		const offset = index - (count - 1) / 2;
		return `rotate(${offset * 3}deg) translateY(${Math.abs(offset) * 1.5}px)`;
	}
</script>

<div class="opponent">
	<div class="who">
		<span class="avatar" aria-hidden="true"><Bot size={15} strokeWidth={2.2} /></span>
		<span class="name">Resi</span>
		{#if thinking}
			<span class="thinking" aria-hidden="true"><i></i><i></i><i></i></span>
		{/if}
		<!-- Always the same element, so won tricks keep flying to it when it becomes clickable. -->
		<button
			type="button"
			class="pill"
			use:mark={'computer-tricks'}
			disabled={!view.opponentFirstTrick}
			aria-label={view.opponentFirstTrick
				? `${tricksLabel(view.opponentTrickCount)}, ersten Stich ansehen`
				: undefined}
			onclick={onfirsttrick}
		>
			{tricksLabel(view.opponentTrickCount)}
			{#if view.opponentFirstTrick}<Eye size={13} strokeWidth={2.4} aria-hidden="true" />{/if}
		</button>
		{#each view.opponentAnnouncements as announcement, i (i)}
			<span
				class="ann"
				class:pending={!announcement.counted}
				title={announcement.counted ? undefined : 'Zählt erst mit dem ersten Stich'}
			>
				<SuitIcon suit={announcement.suit} {deck} size={14} />
				{announcement.points}
				<span class="sr-only">
					in {suitName(deck, announcement.suit)}{announcement.counted ? '' : ', zählt noch nicht'}
				</span>
			</span>
		{/each}
	</div>

	<span class="sr-only">Resi hat {backs.length} Karten in der Hand.</span>
	<div class="backs" use:mark={'computer-hand'} aria-hidden="true">
		{#each backs as i (i)}
			<div
				class="back"
				animate:flip={{ duration: 300 }}
				in:receive={{ key: `computer-back-${i}`, from: anchors.source('talon') }}
			>
				<div class="fan" style:transform={fan(i, backs.length)}>
					<PlayingCard {deck} faceDown />
				</div>
			</div>
		{/each}
	</div>

	<!-- Outside the fan, which is cut off on short screens. -->
	{#if pair.length > 0 && flash}
		<div class="flash">
			<div class="pair">
				{#each pair as card (cardKey(card))}
					<div
						class="flash-card"
						in:receive={{ key: cardKey(card), from: anchors.source('computer-hand') }}
						out:send={{ key: cardKey(card), to: anchors.source('computer-hand') }}
					>
						<PlayingCard {deck} {card} />
					</div>
				{/each}
			</div>
			<span class="badge">{flash.points}!</span>
		</div>
	{/if}
</div>

<style>
	.opponent {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 7px;
	}

	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 7px;
		order: var(--who-order, 0);
		min-height: 28px;
		font-size: 13.5px;
		font-weight: 650;
		color: var(--felt-text);
	}

	.avatar {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.25);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.18);
	}

	.pill,
	.ann {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 9px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.24);
		font-size: 12px;
		font-weight: 750;
		color: var(--felt-text);
	}

	.pill {
		position: relative;
		border: 0;
		font-family: inherit;
		line-height: inherit;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Taps land on 44px around the small pill. */
	.pill::after {
		content: '';
		position: absolute;
		inset: -11px -6px;
	}

	.pill:disabled {
		cursor: default;
	}

	.pill:not(:disabled) {
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.22);
	}

	.pill:not(:disabled):active {
		background: rgb(0 0 0 / 0.4);
	}

	.pill:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	@media (hover: hover) and (pointer: fine) {
		.pill:not(:disabled):hover {
			background: rgb(0 0 0 / 0.36);
		}
	}

	.ann {
		padding-left: 6px;
		background: var(--paper);
		color: var(--ink);
	}

	.ann.pending {
		background: transparent;
		color: var(--felt-text);
		outline: 1.5px dashed rgb(255 250 242 / 0.55);
		outline-offset: -1.5px;
	}

	.thinking {
		display: inline-flex;
		gap: 3px;
		margin-left: -2px;
	}

	.thinking i {
		width: 4px;
		height: 4px;
		border-radius: 999px;
		background: var(--orange-soft);
		animation: blink 1s infinite ease-in-out;
	}

	.thinking i:nth-child(2) {
		animation-delay: 0.15s;
	}

	.thinking i:nth-child(3) {
		animation-delay: 0.3s;
	}

	@keyframes blink {
		0%,
		80%,
		100% {
			opacity: 0.25;
		}
		40% {
			opacity: 1;
		}
	}

	/*
	 * The table sets how much of the cards shows (--opp-show, in card widths). On short screens
	 * only their lower part shows, fading in from the top, so all cards can be larger.
	 */
	.backs {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		height: calc(var(--card-w) * var(--opp-show, 1.6));
		padding: 0 calc(var(--card-w) * 0.32);
		mask-image: var(--opp-mask, none);
	}

	.back {
		width: var(--card-w);
		margin: 0 calc(var(--card-w) * -0.32);
	}

	.fan {
		border-radius: 6% / 3.75%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.3),
			0 4px 10px rgb(0 0 0 / 0.3);
		transition: transform 220ms ease;
	}

	.flash {
		position: absolute;
		top: 50%;
		left: 50%;
		z-index: 5;
		display: flex;
		align-items: center;
		gap: 8px;
		transform: translate(-50%, -38%);
	}

	.pair {
		display: flex;
	}

	.flash-card {
		width: var(--card-w);
		border-radius: 6% / 3.75%;
		box-shadow: 0 10px 24px rgb(0 0 0 / 0.4);
	}

	.flash-card + .flash-card {
		margin-left: calc(var(--card-w) * -0.35);
	}

	.badge {
		padding: 6px 11px;
		border-radius: 999px;
		background: var(--orange);
		color: var(--on-orange);
		font-family: var(--font-serif);
		font-size: 20px;
		font-weight: 700;
		box-shadow: 0 6px 16px rgb(0 0 0 / 0.3);
		animation: pop 380ms cubic-bezier(0.3, 1.4, 0.5, 1);
	}

	@keyframes pop {
		from {
			transform: scale(0.4);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.thinking i,
		.badge {
			animation: none;
		}

		.thinking i {
			opacity: 0.8;
		}

		.fan {
			transition: none;
		}
	}
</style>
