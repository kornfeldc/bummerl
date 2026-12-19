<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	/**
	 * Buttons of the practice table: `primary` (orange), `paper` (raised paper chip), `outline`
	 * (on paper sheets) and `felt` (translucent, on the green table).
	 */
	let {
		variant = 'paper',
		class: className,
		children,
		...rest
	}: HTMLButtonAttributes & {
		variant?: 'primary' | 'paper' | 'outline' | 'felt';
		children: Snippet;
	} = $props();
</script>

<button type="button" {...rest} class={cn('tbtn', variant, className)}>
	{@render children()}
</button>

<style>
	.tbtn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		min-height: 48px;
		padding: 6px 16px;
		border: 0;
		border-radius: 15px;
		font: inherit;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.12;
		text-align: center;
		cursor: pointer;
		touch-action: manipulation;
		transition:
			transform 120ms ease,
			box-shadow 120ms ease,
			background 120ms ease;
	}

	.tbtn:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 3px;
	}

	.tbtn:disabled {
		cursor: default;
		opacity: 0.5;
	}

	.primary {
		color: var(--on-orange);
		background: var(--orange);
		box-shadow:
			0 3px 0 var(--orange-deep),
			0 8px 18px rgb(0 0 0 / 0.2);
	}

	.paper {
		color: var(--ink);
		background: var(--paper);
		box-shadow:
			0 3px 0 var(--paper-edge),
			0 8px 18px rgb(0 0 0 / 0.2);
	}

	.primary:active:not(:disabled),
	.paper:active:not(:disabled) {
		transform: translateY(2px);
		box-shadow: 0 1px 0 var(--paper-edge);
	}

	.primary:active:not(:disabled) {
		box-shadow: 0 1px 0 var(--orange-deep);
	}

	.outline {
		color: var(--ink);
		background: transparent;
		box-shadow: inset 0 0 0 1.5px var(--line-strong);
	}

	.outline:active:not(:disabled) {
		background: var(--paper-hover);
	}

	.felt {
		min-height: 44px;
		border-radius: 999px;
		font-size: 14px;
		font-weight: 650;
		color: var(--cream);
		background: rgb(255 255 255 / 0.08);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.17);
	}

	.felt:active:not(:disabled) {
		background: rgb(255 255 255 / 0.16);
	}

	@media (hover: hover) and (pointer: fine) {
		.primary:hover:not(:disabled) {
			background: var(--orange-hover);
		}

		.paper:hover:not(:disabled) {
			transform: translateY(-1px);
		}

		.outline:hover:not(:disabled) {
			background: var(--paper-hover);
		}

		.felt:hover:not(:disabled) {
			background: rgb(255 255 255 / 0.14);
		}
	}
</style>
