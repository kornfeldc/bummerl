<script lang="ts">
	import { Bot, Eye } from '@lucide/svelte';
	import { flip } from 'svelte/animate';
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import { ROLE_NAMES, roleOf, SEAT_NAMES, type Seat, type SeatView } from '$lib/dreier';
	import type { Bubble, SeatFlash } from '$lib/practice/dreier-game.svelte';
	import { tricksLabel } from '$lib/practice/ledger';
	import type { Anchors, FlightParams, Flights } from '$lib/practice/motion';
	import {
		cardKey,
		cardName,
		rankName,
		suitName,
		type Card,
		type DeckStyle
	} from '$lib/schnapsen/cards';
	import SpeechBubble from './speech-bubble.svelte';

	/**
	 * Franz (top left) or Resi (top right): name row with trick count, a cut-off fan of face-down
	 * cards with the seat's role, 20/40 and a turned-up trump card on it, and the latest call as a
	 * speech bubble. During play the trick count opens the "Stiche" sheet.
	 */
	let {
		seat,
		view,
		deck,
		thinking,
		bubble,
		flash,
		flights,
		anchors,
		ontricks
	}: {
		seat: Seat;
		view: SeatView;
		deck: DeckStyle;
		thinking: boolean;
		bubble: Bubble | undefined;
		flash: SeatFlash | null;
		flights: Flights;
		anchors: Anchors;
		ontricks: () => void;
	} = $props();

	// Local wrappers: directives need plain identifiers.
	const send = (node: Element, params: FlightParams) => flights.send(node, params);
	const receive = (node: Element, params: FlightParams) => flights.receive(node, params);
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const name = $derived(SEAT_NAMES[seat]);
	const backs = $derived(Array.from({ length: view.handCounts[seat] }, (_, i) => i));
	const playing = $derived(view.phase === 'play' || view.phase === 'done');
	const tricks = $derived(view.trickCounts[seat]);
	const declarer = $derived(view.declarer === seat);
	const role = $derived.by(() => {
		if (view.declarer !== null) return declarer ? 'Alleinspieler' : 'Gegenspieler';
		return ROLE_NAMES[roleOf(view.dealer, seat)];
	});
	/** Once the seat has a trick, the "Stiche" sheet shows it (or its side's first trick). */
	const canOpen = $derived(playing && tricks > 0);
	/** The turned-up card, known to be in this seat's hand until it is played. */
	const turnedUp = $derived.by(() => {
		const card = view.turnedUp;
		if (!card || view.roles.vorhand !== seat || view.result) return null;
		const played = view.played.some(
			(other) => other.suit === card.suit && other.rank === card.rank
		);
		return played ? null : card;
	});
	const pair = $derived<Card[]>(
		flash?.seat === seat
			? [
					{ suit: flash.suit, rank: 'K' },
					{ suit: flash.suit, rank: 'O' }
				]
			: []
	);

	function fan(index: number, count: number): string {
		const offset = index - (count - 1) / 2;
		return `rotate(${offset * 3.5}deg) translateY(${Math.abs(offset) * 1.5}px)`;
	}
</script>

<div class="seat {seat}">
	<div class="who">
		<span class="avatar" aria-hidden="true"><Bot size={15} strokeWidth={2.2} /></span>
		<span class="name">{name}</span>
		{#if thinking}
			<span class="thinking" aria-hidden="true"><i></i><i></i><i></i></span>
		{/if}
		<!-- Always the same element, so won tricks keep flying to it. -->
		<button
			type="button"
			class="pill"
			class:gone={!playing}
			use:mark={`${seat}-tricks`}
			disabled={!canOpen}
			aria-label={canOpen ? `${name}: ${tricksLabel(tricks)}, Stiche ansehen` : undefined}
			onclick={ontricks}
		>
			{tricksLabel(tricks)}
			{#if canOpen}<Eye size={13} strokeWidth={2.4} aria-hidden="true" />{/if}
		</button>
	</div>

	<div class="fan-wrap">
		<span class="sr-only">{name} hat {backs.length} Karten in der Hand.</span>
		<div class="backs" style:--n={backs.length} use:mark={`${seat}-hand`} aria-hidden="true">
			{#each backs as i (i)}
				<div
					class="back"
					animate:flip={{ duration: 220 }}
					in:receive={{ key: `${seat}-back-${i}`, from: anchors.source('talon') }}
				>
					<div class="fan" style:transform={fan(i, backs.length)}>
						<PlayingCard {deck} faceDown />
					</div>
				</div>
			{/each}
		</div>
		{#if bubble}
			<div class="say"><SpeechBubble {bubble} /></div>
		{/if}
		<div class="tags">
			<span class="role" class:declarer>{role}</span>
			{#each view.announcements[seat] as announcement, i (i)}
				<span
					class="ann"
					class:pending={!announcement.counted}
					title={announcement.counted ? undefined : 'Zählt erst mit dem ersten Stich der Seite'}
				>
					<SuitIcon suit={announcement.suit} {deck} size={13} />
					{announcement.points}
					<span class="sr-only">
						in {suitName(deck, announcement.suit)}{announcement.counted ? '' : ', zählt noch nicht'}
					</span>
				</span>
			{/each}
			{#if turnedUp}
				<span class="ann turned" title="Aufgeschlagen, liegt in {name}s Hand">
					<SuitIcon suit={turnedUp.suit} {deck} size={13} />
					{rankName(deck, turnedUp.rank)}
					<span class="sr-only">: {name} hält {cardName(deck, turnedUp)} (aufgeschlagen)</span>
				</span>
			{/if}
		</div>
	</div>

	{#if pair.length > 0 && flash}
		<div class="flash">
			<div class="pair">
				{#each pair as card (cardKey(card))}
					<div
						class="flash-card"
						in:receive={{ key: cardKey(card), from: anchors.source(`${seat}-hand`) }}
						out:send={{ key: cardKey(card), to: anchors.source(`${seat}-hand`) }}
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
	.seat {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.who {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		order: var(--who-order, 0);
		min-width: 0;
		max-width: 100%;
		min-height: 28px;
		font-size: 13.5px;
		font-weight: 650;
		color: var(--felt-text);
		white-space: nowrap;
	}

	.avatar {
		display: grid;
		flex: none;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.25);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.18);
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* Below 360px the name and the trick count need the room. */
	@media (max-width: 359px) {
		.avatar {
			display: none;
		}
	}

	.pill,
	.ann,
	.role {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 9px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.24);
		font-size: 12px;
		font-weight: 750;
		color: var(--felt-text);
		white-space: nowrap;
	}

	.pill {
		position: relative;
		flex: none;
		border: 0;
		font-family: inherit;
		line-height: inherit;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Before play the pill only keeps its place as the anchor for won tricks. */
	.pill.gone {
		display: none;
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

	.thinking {
		display: inline-flex;
		flex: none;
		gap: 3px;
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

	.fan-wrap {
		position: relative;
		max-width: 100%;
	}

	/*
	 * The table sets how much of the cards shows (--opp-show, in card widths). On short screens only
	 * their lower part shows, fading in from the top, so all cards can be larger.
	 */
	.backs {
		/* Each further card adds --step card widths; with more than six cards they close up. */
		--step: min(0.26, calc(1.56 / max(var(--n), 1)));
		display: flex;
		align-items: flex-end;
		justify-content: center;
		height: calc(var(--card-w) * var(--opp-show, 1.6));
		padding: 0 calc(var(--card-w) * (1 - var(--step)) / 2);
		mask-image: var(--opp-mask, none);
	}

	.back {
		width: var(--card-w);
		margin: 0 calc(var(--card-w) * (var(--step) - 1) / 2);
	}

	.fan {
		border-radius: 6% / 3.75%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.3),
			0 4px 10px rgb(0 0 0 / 0.3);
		transition: transform 220ms ease;
	}

	/* The latest call sits on the fan, just above the role. */
	.say {
		position: absolute;
		bottom: 29px;
		left: 50%;
		z-index: 3;
		width: 0;
		height: 0;
	}

	.say :global(.bubble) {
		top: auto;
		bottom: 0;
		translate: -50% 0;
		max-width: calc(100vw / 2 - 24px);
		padding: 4px 10px;
		border-radius: 12px;
		font-size: 13px;
	}

	.say :global(.bubble.double) {
		font-size: 15px;
	}

	/* Role, 20/40 and a turned-up card lie on the lower edge of the fan. */
	.tags {
		position: absolute;
		right: 0;
		bottom: 6px;
		left: 0;
		z-index: 2;
		display: flex;
		flex-wrap: wrap-reverse;
		align-items: center;
		justify-content: center;
		gap: 4px;
		pointer-events: none;
	}

	.role {
		background: rgb(9 36 29 / 0.82);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.16);
	}

	.role.declarer {
		background: var(--orange);
		color: var(--on-orange);
		box-shadow: 0 3px 8px rgb(0 0 0 / 0.25);
	}

	.ann {
		padding-left: 6px;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 3px 8px rgb(0 0 0 / 0.25);
	}

	.ann.pending {
		background: rgb(9 36 29 / 0.82);
		color: var(--felt-text);
		outline: 1.5px dashed rgb(255 250 242 / 0.55);
		outline-offset: -1.5px;
	}

	.flash {
		position: absolute;
		top: 30%;
		left: 50%;
		z-index: 7;
		display: flex;
		align-items: center;
		gap: 8px;
		transform: translateX(-50%);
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
		animation: pop 320ms cubic-bezier(0.3, 1.4, 0.5, 1);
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
