<script lang="ts">
	import { cn } from '$lib/utils';

	/**
	 * The dashed, card-sized place where the next card goes, with a short hint ("Du spielst aus").
	 * Text and padding scale with the card, and long German words hyphenate (or break as a last
	 * resort), so the hint never sticks out of the slot on small cards.
	 */
	let {
		text,
		hidden = false,
		highlight = false,
		class: className
	}: { text: string; hidden?: boolean; highlight?: boolean; class?: string } = $props();
</script>

<div class={cn('slot', className)} class:hidden class:highlight aria-hidden={hidden}>
	<span>{text}</span>
</div>

<style>
	.slot {
		display: grid;
		place-items: center;
		width: var(--card-w);
		aspect-ratio: 5 / 8;
		padding: clamp(3px, calc(var(--card-w) * 0.07), 9px);
		border-radius: 10px;
		border: 1.5px dashed rgb(229 139 88 / 0.75);
		background: rgb(229 139 88 / 0.07);
		color: var(--orange-soft);
		font-size: clamp(9px, calc(var(--card-w) * 0.16), 20px);
		font-weight: 750;
		line-height: 1.15;
		text-align: center;
		-webkit-hyphens: auto;
		hyphens: auto;
		overflow-wrap: anywhere;
		transition: opacity 160ms ease;
	}

	.slot span {
		min-width: 0;
		max-width: 100%;
	}

	.slot.highlight {
		border-color: var(--orange-soft);
		background: rgb(229 139 88 / 0.14);
		animation: breathe 1.8s ease-in-out infinite;
	}

	.slot.hidden {
		opacity: 0;
		animation: none;
	}

	@keyframes breathe {
		50% {
			background: rgb(229 139 88 / 0.2);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.slot {
			transition: none;
		}

		.slot.highlight {
			animation: none;
		}
	}
</style>
