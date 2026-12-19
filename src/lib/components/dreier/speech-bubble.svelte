<script lang="ts">
	import type { Bubble } from '$lib/practice/dreier-game.svelte';

	/**
	 * A call ("Gang", "Weiter", "Kontra!"), placed on a zero-size anchor by the parent: centred on it
	 * (`tail: 'none'`, on an opponent's cards) or above it with a tail pointing down (your own call).
	 */
	let { bubble, tail = 'none' }: { bubble: Bubble; tail?: 'none' | 'down' } = $props();
</script>

{#key bubble.id}
	<span class="bubble {bubble.tone} {tail}" aria-hidden="true">{bubble.text}</span>
{/key}

<style>
	.bubble {
		position: absolute;
		left: 0;
		z-index: 6;
		max-width: min(44vw, 220px);
		padding: 6px 12px;
		border-radius: 14px;
		background: var(--paper);
		color: var(--ink);
		font-size: 14px;
		font-weight: 750;
		line-height: 1.2;
		text-align: center;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.06),
			0 8px 20px rgb(0 0 0 / 0.34);
		pointer-events: none;
		animation: pop 260ms cubic-bezier(0.3, 1.4, 0.5, 1);
	}

	.none {
		top: 0;
		translate: -50% -50%;
	}

	.down {
		bottom: 9px;
		translate: -50% 0;
		overflow: visible;
	}

	.down::after {
		content: '';
		position: absolute;
		bottom: -5px;
		left: 50%;
		width: 11px;
		height: 11px;
		margin-left: -5.5px;
		border-radius: 2px;
		background: inherit;
		transform: rotate(45deg);
	}

	.pass {
		background: var(--paper-sunk);
		color: var(--muted-ink);
	}

	.double {
		background: var(--orange);
		color: var(--on-orange);
		font-family: var(--font-serif);
		font-size: 16px;
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.7);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bubble {
			animation: none;
		}
	}
</style>
