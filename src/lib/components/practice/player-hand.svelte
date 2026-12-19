<script lang="ts">
	import { flip } from 'svelte/animate';
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import type { Anchors, FlightParams, Flights } from '$lib/practice/motion';
	import { prefersReducedMotion } from '$lib/practice/motion';
	import { cardKey, cardName, type Card, type DeckStyle } from '$lib/schnapsen/cards';
	import KeyHint from './key-hint.svelte';

	const NONE: ReadonlySet<string> = new Set();

	/**
	 * The player's hand. A tap or click plays a legal card; press and hold (touch) or drag (mouse)
	 * reorders without playing; Alt + arrow keys move a focused card. At the three-player table a tap
	 * may also pick a card (discarding), and up to eight cards squeeze into the width (`fit`).
	 */
	let {
		hand,
		deck,
		playable,
		yourTurn,
		announcing,
		selected = NONE,
		fresh = NONE,
		picking = false,
		fit = false,
		flights,
		anchors,
		onplay,
		onreorder
	}: {
		hand: Card[];
		deck: DeckStyle;
		/** Keys of the cards a tap would play now. */
		playable: ReadonlySet<string>;
		/** It is the player's turn: cards outside `playable` are shown dimmed. */
		yourTurn: boolean;
		/** An announcement is being made: König and Ober of the pair are highlighted. */
		announcing: boolean;
		/** Keys of picked cards, shown lifted (e.g. the two cards to discard). */
		selected?: ReadonlySet<string>;
		/** Keys of cards that just came into the hand (the talon), marked "neu". */
		fresh?: ReadonlySet<string>;
		/** A tap picks or unpicks a card (`selected`) instead of playing it. */
		picking?: boolean;
		/** Overlap the cards more when needed, so any number of cards fits the width. */
		fit?: boolean;
		flights: Flights;
		anchors: Anchors;
		onplay: (card: Card) => void;
		onreorder: (from: number, to: number) => void;
	} = $props();

	// Local wrappers: directives need plain identifiers.
	const send = (node: Element, params: FlightParams) => flights.send(node, params);
	const receive = (node: Element, params: FlightParams) => flights.receive(node, params);
	const mark = (node: HTMLElement, name: string) => anchors.mark(node, name);

	const LONG_PRESS_MS = 330;
	const MOUSE_SLOP = 6;
	const TOUCH_SLOP = 10;

	interface Press {
		id: number;
		x: number;
		y: number;
		index: number;
		touch: boolean;
		element: HTMLElement;
	}
	interface Drag {
		key: string;
		from: number;
		target: number;
		dx: number;
		dy: number;
		slots: number[];
	}

	let press: Press | null = null;
	let pressTimer: ReturnType<typeof setTimeout> | null = null;
	let suppressClick = false;
	let drag = $state<Drag | null>(null);
	let settle = $state<{ key: string; x: number; y: number; animate: boolean } | null>(null);
	let instant = $state(false);
	let list: HTMLOListElement;

	const step = $derived(drag && drag.slots.length > 1 ? drag.slots[1] - drag.slots[0] : 0);

	/** Up to five cards fan out fully; more cards fan out less, so the outer ones stay low. */
	function spread(count: number): number {
		return Math.min(1, 5 / count);
	}

	function fanAngle(index: number, count: number): number {
		return (index - (count - 1) / 2) * 3.5 * spread(count);
	}

	function arc(index: number, count: number): number {
		const offset = index - (count - 1) / 2;
		return offset * offset * 2 * spread(count) ** 2;
	}

	function shiftFor(index: number): number {
		if (!drag || index === drag.from) return 0;
		const { from, target } = drag;
		if (target > from && index > from && index <= target) return -step;
		if (target < from && index >= target && index < from) return step;
		return 0;
	}

	function clearPress() {
		if (pressTimer) clearTimeout(pressTimer);
		pressTimer = null;
	}

	function beginDrag() {
		if (!press) return;
		const items = [...list.querySelectorAll<HTMLElement>(':scope > li')];
		const slots = items.map((item) => {
			const rect = item.getBoundingClientRect();
			return rect.left + rect.width / 2;
		});
		const card = hand[press.index];
		if (!card) return;
		drag = { key: cardKey(card), from: press.index, target: press.index, dx: 0, dy: 0, slots };
		suppressClick = true;
		try {
			press.element.setPointerCapture(press.id);
		} catch {
			// The pointer may already be gone.
		}
		if (press.touch) navigator.vibrate?.(12);
	}

	function onpointerdown(event: PointerEvent, index: number) {
		if (event.button !== 0 || drag) return;
		suppressClick = false;
		const element = event.currentTarget as HTMLElement;
		press = {
			id: event.pointerId,
			x: event.clientX,
			y: event.clientY,
			index,
			touch: event.pointerType !== 'mouse',
			element
		};
		clearPress();
		if (press.touch) pressTimer = setTimeout(beginDrag, LONG_PRESS_MS);
	}

	function onpointermove(event: PointerEvent) {
		if (!press || event.pointerId !== press.id) return;
		const dx = event.clientX - press.x;
		const dy = event.clientY - press.y;
		if (!drag) {
			const distance = Math.hypot(dx, dy);
			if (press.touch) {
				if (distance > TOUCH_SLOP) {
					clearPress();
					suppressClick = true;
					press = null;
				}
				return;
			}
			if (distance < MOUSE_SLOP) return;
			beginDrag();
			if (!drag) return;
		}
		const current = drag as Drag;
		const x = current.slots[current.from] + dx;
		let target = 0;
		let best = Infinity;
		current.slots.forEach((slot, i) => {
			const distance = Math.abs(slot - x);
			if (distance < best) {
				best = distance;
				target = i;
			}
		});
		drag = { ...current, dx, dy: Math.max(-60, Math.min(24, dy)), target };
	}

	async function onpointerup(event: PointerEvent) {
		if (!press || event.pointerId !== press.id) return;
		clearPress();
		press = null;
		const done = drag;
		if (!done) return;
		drag = null;
		if (done.target === done.from) {
			settle = { key: done.key, x: done.dx, y: done.dy, animate: false };
		} else {
			const visual = done.slots[done.from] + done.dx;
			settle = { key: done.key, x: visual - done.slots[done.target], y: done.dy, animate: false };
			instant = true;
			onreorder(done.from, done.target);
		}
		await nextFrame();
		await nextFrame();
		instant = false;
		if (settle) settle = { ...settle, x: 0, y: 0, animate: true };
		setTimeout(() => (settle = null), 260);
	}

	function nextFrame(): Promise<void> {
		return new Promise((resolve) => requestAnimationFrame(() => resolve()));
	}

	function onpointercancel() {
		clearPress();
		press = null;
		if (drag) {
			const done = drag;
			drag = null;
			settle = { key: done.key, x: 0, y: 0, animate: true };
			setTimeout(() => (settle = null), 260);
		}
	}

	function onclick(card: Card) {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		onplay(card);
	}

	function onkeydown(event: KeyboardEvent, index: number) {
		if (!event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
		event.preventDefault();
		const to = index + (event.key === 'ArrowLeft' ? -1 : 1);
		if (to < 0 || to >= hand.length) return;
		onreorder(index, to);
		requestAnimationFrame(() =>
			list.querySelectorAll<HTMLElement>(':scope > li button')[to]?.focus()
		);
	}

	function styleFor(card: Card, index: number): string {
		const key = cardKey(card);
		const count = hand.length;
		if (drag?.key === key) {
			return `translate: ${drag.dx}px ${drag.dy - 14}px; rotate: 0deg; scale: 1.06;`;
		}
		if (settle?.key === key) {
			return `translate: ${settle.x}px ${settle.y + arc(index, count)}px; rotate: ${fanAngle(index, count)}deg;`;
		}
		return `translate: ${shiftFor(index)}px ${arc(index, count)}px; rotate: ${fanAngle(index, count)}deg;`;
	}

	const flipDuration = $derived(instant || prefersReducedMotion() ? 0 : 320);
</script>

<ol
	class="hand"
	class:dragging={drag !== null}
	class:instant
	class:fit
	class:picking
	style:--n={hand.length}
	bind:this={list}
	use:mark={'player-hand'}
	aria-label="Deine Karten"
	oncontextmenu={(event) => event.preventDefault()}
>
	{#each hand as card, index (cardKey(card))}
		{@const key = cardKey(card)}
		{@const canPlay = playable.has(key)}
		<li
			animate:flip={{ duration: flipDuration }}
			in:receive={{ key, from: anchors.source('talon') }}
			out:send={{ key }}
			class:lifted={drag?.key === key}
		>
			<div
				class="seat"
				class:settling={settle?.key === key && !settle.animate}
				style={styleFor(card, index)}
			>
				<button
					type="button"
					class="card-btn"
					data-card={key}
					data-playable={canPlay}
					class:blocked={yourTurn && !canPlay}
					class:pick={announcing && canPlay}
					class:chosen={selected.has(key)}
					aria-disabled={!canPlay}
					aria-pressed={picking ? selected.has(key) : undefined}
					aria-label="{cardName(deck, card)}{fresh.has(key) ? ', neu' : ''}{canPlay
						? ''
						: yourTurn
							? picking
								? ', nicht wählbar'
								: ', nicht spielbar'
							: ''}"
					onclick={() => onclick(card)}
					onpointerdown={(event) => onpointerdown(event, index)}
					{onpointermove}
					{onpointerup}
					{onpointercancel}
					onkeydown={(event) => onkeydown(event, index)}
				>
					<PlayingCard {deck} {card} />
					{#if fresh.has(key)}<span class="fresh" aria-hidden="true">neu</span>{/if}
				</button>
			</div>
			<KeyHint key={String(index + 1)} />
		</li>
	{/each}
</ol>

<style>
	.hand {
		/* How far a picked card rises: a fifth of a card, but at most 28px on large cards. */
		--lift: min(calc(var(--card-w) * 0.22), 28px);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		min-height: calc(var(--card-w) * 1.6 + 14px);
		margin: 0;
		padding: 10px 0 6px;
		list-style: none;
		-webkit-touch-callout: none;
		user-select: none;
		-webkit-user-select: none;
	}

	/*
	 * While you pick cards, the cards sit lower by the lift, so picked ones never cover the buttons
	 * above. The hand keeps its height: the rows above stay where they are.
	 */
	.hand.picking {
		padding-top: calc(10px + var(--lift));
		margin-bottom: calc(-1 * var(--lift));
	}

	li {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: var(--card-w);
		/* Proportional overlap, but never less than 44px of each card left to tap. */
		margin: 0 max(calc(var(--card-w) * -0.085), calc((44px - var(--card-w)) / 2));
	}

	/*
	 * Three-player table: the overlap grows with the number of cards so up to eight fit the width.
	 * The cards span n card widths less the n - 1 overlaps, plus 0.4 card widths for the tilted outer
	 * cards, which may reach 8px into the page gutters. Each card keeps 44px to tap where the width
	 * allows.
	 */
	.fit li {
		margin: 0
			min(
				max(calc(var(--card-w) * -0.12), calc((44px - var(--card-w)) / 2)),
				calc((100% + 16px - (var(--n) + 0.4) * var(--card-w)) / max(2 * var(--n) - 2, 1))
			);
	}

	li.lifted {
		z-index: 10;
	}

	.seat {
		width: 100%;
		transform-origin: 50% 90%;
		transition:
			translate 200ms ease,
			rotate 200ms ease,
			scale 160ms ease;
	}

	.dragging .seat {
		transition:
			translate 160ms ease,
			rotate 160ms ease;
	}

	.lifted .seat,
	.instant .seat,
	.seat.settling {
		transition: none;
	}

	.card-btn {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		border-radius: 6% / 3.75%;
		background: transparent;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.25),
			0 8px 18px rgb(0 0 0 / 0.3);
		cursor: default;
		touch-action: none;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 150ms ease,
			filter 150ms ease,
			box-shadow 150ms ease;
	}

	.card-btn[data-playable='true'] {
		cursor: pointer;
	}

	.card-btn :global(svg) {
		pointer-events: none;
	}

	.card-btn.blocked {
		filter: brightness(0.6) saturate(0.65);
		transform: translateY(7px);
	}

	.card-btn.pick {
		box-shadow:
			0 0 0 3px var(--orange-soft),
			0 10px 22px rgb(0 0 0 / 0.35);
		transform: translateY(-8px);
	}

	.card-btn.chosen {
		box-shadow:
			0 0 0 3px var(--orange),
			0 14px 26px rgb(0 0 0 / 0.38);
		transform: translateY(calc(-1 * var(--lift)));
	}

	/* On the top edge at the left, the part of a card its right-hand neighbour never covers. */
	.fresh {
		position: absolute;
		top: 0;
		left: 4%;
		z-index: 1;
		translate: 0 -55%;
		padding: 2px 6px;
		border-radius: 999px;
		background: var(--orange);
		color: var(--on-orange);
		font-size: clamp(9px, calc(var(--card-w) * 0.14), 12px);
		font-weight: 800;
		letter-spacing: 0.04em;
		line-height: 1.2;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.25);
		pointer-events: none;
	}

	.lifted .card-btn {
		box-shadow:
			0 2px 2px rgb(0 0 0 / 0.2),
			0 22px 36px rgb(0 0 0 / 0.42);
		cursor: grabbing;
	}

	.card-btn:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 3px;
	}

	@media (hover: hover) and (pointer: fine) {
		.card-btn[data-playable='true']:hover {
			transform: translateY(-10px);
		}

		.card-btn.pick:hover {
			transform: translateY(-14px);
		}

		/* A picked card stays up under the pointer. */
		.card-btn.chosen:hover {
			transform: translateY(calc(-1 * var(--lift)));
		}
	}

	li :global(kbd) {
		margin-top: 8px;
		color: var(--felt-text);
	}

	@media (prefers-reduced-motion: reduce) {
		.seat,
		.card-btn {
			transition: none;
		}
	}
</style>
