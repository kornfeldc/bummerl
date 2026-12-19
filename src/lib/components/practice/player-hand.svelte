<script lang="ts">
	import { flip } from 'svelte/animate';
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import type { Anchors, FlightParams, Flights } from '$lib/practice/motion';
	import { prefersReducedMotion } from '$lib/practice/motion';
	import { cardKey, cardName, type Card, type DeckStyle } from '$lib/schnapsen/cards';
	import KeyHint from './key-hint.svelte';

	/**
	 * The player's hand. A tap or click plays a legal card; press and hold (touch) or drag (mouse)
	 * reorders without playing; Alt + arrow keys move a focused card.
	 */
	let {
		hand,
		deck,
		playable,
		yourTurn,
		announcing,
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

	function fanAngle(index: number, count: number): number {
		return (index - (count - 1) / 2) * 3.5;
	}

	function arc(index: number, count: number): number {
		const offset = index - (count - 1) / 2;
		return offset * offset * 2;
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

	const flipDuration = $derived(instant || prefersReducedMotion() ? 0 : 260);
</script>

<ol
	class="hand"
	class:dragging={drag !== null}
	class:instant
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
					aria-disabled={!canPlay}
					aria-label="{cardName(deck, card)}{canPlay ? '' : yourTurn ? ', nicht spielbar' : ''}"
					onclick={() => onclick(card)}
					onpointerdown={(event) => onpointerdown(event, index)}
					{onpointermove}
					{onpointerup}
					{onpointercancel}
					onkeydown={(event) => onkeydown(event, index)}
				>
					<PlayingCard {deck} {card} />
				</button>
			</div>
			<KeyHint key={String(index + 1)} />
		</li>
	{/each}
</ol>

<style>
	.hand {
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

	li {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: var(--card-w);
		/* Proportional overlap, but never less than 44px of each card left to tap. */
		margin: 0 max(calc(var(--card-w) * -0.085), calc((44px - var(--card-w)) / 2));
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
