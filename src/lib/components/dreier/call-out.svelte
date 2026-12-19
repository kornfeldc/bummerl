<script lang="ts">
	import { Bot, Play } from '@lucide/svelte';
	import { backOut, cubicInOut, cubicOut } from 'svelte/easing';
	import { fade, type TransitionConfig } from 'svelte/transition';
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import type { Callout } from '$lib/practice/dreier-game.svelte';
	import { prefersReducedMotion, type Anchors } from '$lib/practice/motion';
	import type { DeckStyle } from '$lib/schnapsen/cards';

	/**
	 * A call shown large in the middle of the table ("Franz sagt an: Bettler"). It grows out of the
	 * speaker's cards; the contract and the start of play shrink into the contract banner when they
	 * go, the others fade. A tap lets it go at once. Screen readers get the same text from the live
	 * region, so this layer is hidden from them.
	 */
	let {
		callout,
		deck,
		anchors,
		onskip
	}: {
		callout: Callout | null;
		deck: DeckStyle;
		anchors: Anchors;
		onskip: () => void;
	} = $props();

	function centre(rect: DOMRect) {
		return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
	}

	/** Grows out of the speaker's cards, with a little overshoot. */
	function emerge(node: HTMLElement, { from }: { from: string }): TransitionConfig {
		if (prefersReducedMotion()) return { duration: 0 };
		const own = node.getBoundingClientRect();
		const origin = anchors.rect(from);
		const a = centre(own);
		const b = origin ? centre(origin) : a;
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		return {
			duration: 520,
			easing: backOut,
			css: (t, u) =>
				`transform: translate(${u * dx}px, ${u * dy}px) scale(${0.3 + 0.7 * t}); opacity: ${Math.min(1, t * 2.5)};`
		};
	}

	/** Shrinks into the banner (contract, start of play), or fades. */
	function leave(node: HTMLElement, { lands }: { lands: boolean }): TransitionConfig {
		if (prefersReducedMotion()) return { duration: 0 };
		const own = node.getBoundingClientRect();
		const target = lands ? anchors.rect('banner') : null;
		if (!target || own.width === 0) {
			return {
				duration: 220,
				easing: cubicOut,
				css: (t) => `opacity: ${t}; transform: scale(${0.9 + 0.1 * t});`
			};
		}
		const a = centre(own);
		const b = centre(target);
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		// Small enough to vanish into the pill, which is far lower than the callout.
		const scale = Math.min(1, Math.max(0.2, (target.height * 2) / own.height));
		return {
			duration: 600,
			easing: cubicInOut,
			css: (t, u) =>
				`transform: translate(${u * dx}px, ${u * dy}px) scale(${t + u * scale}); opacity: ${Math.min(1, t * 3)};`
		};
	}
</script>

<div class="layer" aria-hidden="true">
	{#if callout}
		<div class="dim" transition:fade|global={{ duration: prefersReducedMotion() ? 0 : 260 }}></div>
	{/if}
	<!-- A keyed list of at most one, so a callout that goes keeps its text while it leaves. -->
	{#each callout ? [callout] : [] as shown (shown.id)}
		<button
			type="button"
			tabindex="-1"
			class="callout {shown.kind}"
			in:emerge={{ from: `${shown.seat}-hand` }}
			out:leave={{ lands: shown.kind === 'contract' || shown.kind === 'start' }}
			onclick={onskip}
		>
			<span class="label">
				{#if shown.seat !== 'player'}<Bot size={15} strokeWidth={2.2} />{/if}
				{shown.label}
			</span>
			<span class="title">
				{#if shown.suit}<SuitIcon suit={shown.suit} {deck} size={28} />{/if}
				{shown.title}
			</span>
			{#if shown.chips.length > 0}
				<span class="chips">
					{#each shown.chips as chip (chip.text)}
						<span class="chip {chip.tone ?? ''}">
							{#if chip.suit}<SuitIcon suit={chip.suit} {deck} size={15} />{/if}
							{chip.text}
						</span>
					{/each}
				</span>
			{/if}
			{#if shown.footer}
				<span class="footer"><Play size={14} strokeWidth={2.6} />{shown.footer}</span>
			{/if}
		</button>
	{/each}
</div>

<style>
	.layer {
		position: absolute;
		inset: 0;
		z-index: 6;
		display: grid;
		place-items: center;
		pointer-events: none;
	}

	.dim {
		grid-area: 1 / 1;
		width: 130%;
		height: 130%;
		background: radial-gradient(closest-side, rgb(0 0 0 / 0.32), transparent);
	}

	.callout {
		grid-area: 1 / 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		min-width: min(230px, 86%);
		max-width: min(92%, 360px);
		padding: 12px 22px 14px;
		border: 0;
		border-radius: 20px;
		background: var(--paper);
		color: var(--ink);
		font: inherit;
		text-align: center;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.06),
			0 18px 42px rgb(0 0 0 / 0.45);
		pointer-events: auto;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--muted-ink);
		font-size: 12px;
		font-weight: 800;
		letter-spacing: 0.07em;
		text-transform: uppercase;
	}

	.title {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--font-serif);
		font-size: clamp(26px, calc(var(--card-w) * 0.42), 40px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.01em;
		overflow-wrap: anywhere;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 5px;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 10px;
		border-radius: 999px;
		background: var(--paper-sunk);
		color: var(--ink);
		font-size: 12.5px;
		font-weight: 750;
		white-space: nowrap;
	}

	.chip.muted {
		color: var(--muted-ink);
	}

	.chip.hot {
		background: var(--orange);
		color: var(--on-orange);
	}

	.footer {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-top: 4px;
		padding-top: 9px;
		border-top: 1.5px dashed var(--line);
		color: var(--accent-ink);
		font-size: 15px;
		font-weight: 800;
	}

	/* Kontra and Re: orange, a little louder. */
	.double {
		background: var(--orange);
		color: var(--on-orange);
	}

	.double .label {
		color: var(--on-orange);
		opacity: 0.85;
	}

	/* The contract and the start of play: an orange rim, and the title larger still. */
	.contract,
	.start {
		box-shadow:
			0 0 0 2.5px var(--orange-soft),
			0 18px 42px rgb(0 0 0 / 0.45);
	}

	.contract .title,
	.start .title {
		font-size: clamp(28px, calc(var(--card-w) * 0.46), 44px);
	}
</style>
