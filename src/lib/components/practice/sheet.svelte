<script lang="ts">
	import { X } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	/**
	 * A modal sheet on the native <dialog>: slides up from the bottom on phones, centred on wide
	 * screens. Focus is trapped and Escape closes it when `dismissible`.
	 */
	let {
		open,
		title,
		eyebrow,
		dismissible = true,
		onclose,
		initialFocus,
		wide = false,
		xwide = false,
		children
	}: {
		open: boolean;
		title: string;
		eyebrow?: string;
		dismissible?: boolean;
		onclose?: () => void;
		/** CSS selector of the element to focus when the sheet opens. */
		initialFocus?: string;
		wide?: boolean;
		/** For content that needs room, such as the tricks at a readable size. */
		xwide?: boolean;
		children: Snippet;
	} = $props();

	let dialog: HTMLDialogElement;
	const titleId = $props.id();

	$effect(() => {
		if (open && !dialog.open) {
			dialog.showModal();
			const target = initialFocus ? dialog.querySelector<HTMLElement>(initialFocus) : null;
			target?.focus({ preventScroll: true });
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});

	function cancel(event: Event) {
		event.preventDefault();
		if (dismissible) onclose?.();
	}

	function backdrop(event: MouseEvent) {
		if (dismissible && event.target === dialog) onclose?.();
	}
</script>

<dialog
	bind:this={dialog}
	class="sheet"
	class:wide
	class:xwide
	aria-labelledby={titleId}
	oncancel={cancel}
	onclick={backdrop}
>
	<div class="body">
		<div class="grip" aria-hidden="true"></div>
		<header>
			<div class="min-w-0">
				{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
				<h2 id={titleId}>{title}</h2>
			</div>
			{#if dismissible}
				<button type="button" class="close" aria-label="Schließen" onclick={() => onclose?.()}>
					<X size={20} strokeWidth={2.2} />
				</button>
			{/if}
		</header>
		{@render children()}
	</div>
</dialog>

<style>
	.sheet {
		width: 100%;
		max-width: 100%;
		max-height: min(92dvh, 100%);
		margin: auto 0 0;
		padding: 0;
		border: 0;
		border-radius: 26px 26px 0 0;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 -18px 50px rgb(0 0 0 / 0.35);
		overflow: auto;
		overscroll-behavior: contain;
	}

	.sheet[open] {
		animation: sheet-up 280ms cubic-bezier(0.2, 0.9, 0.25, 1);
	}

	.sheet::backdrop {
		background: rgb(6 24 20 / 0.55);
		backdrop-filter: blur(2px);
	}

	.sheet[open]::backdrop {
		animation: fade-in 240ms ease-out;
	}

	.body {
		padding: 10px 20px max(20px, env(safe-area-inset-bottom));
	}

	.grip {
		width: 40px;
		height: 4px;
		margin: 0 auto 10px;
		border-radius: 999px;
		background: var(--line);
	}

	header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 14px;
	}

	.eyebrow {
		margin: 0 0 4px;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}

	h2 {
		margin: 0;
		font-family: var(--font-serif);
		font-size: 26px;
		font-weight: 600;
		line-height: 1.12;
		letter-spacing: -0.01em;
	}

	.close {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		margin: -6px -8px 0 0;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--muted-ink);
		cursor: pointer;
	}

	.close:focus-visible {
		outline: 2px solid var(--orange);
		outline-offset: 2px;
	}

	@media (hover: hover) {
		.close:hover {
			background: var(--paper-hover);
		}
	}

	@media (min-width: 640px) and (min-height: 520px) {
		.sheet {
			width: min(440px, calc(100% - 48px));
			margin: auto;
			border-radius: 26px;
			box-shadow: 0 28px 70px rgb(0 0 0 / 0.4);
		}

		.sheet.wide {
			width: min(520px, calc(100% - 48px));
		}

		.sheet.xwide {
			width: min(1040px, calc(100% - 48px));
		}

		.sheet[open] {
			animation-name: sheet-pop;
		}

		.grip {
			display: none;
		}

		.body {
			padding: 22px 26px 24px;
		}
	}

	@keyframes sheet-up {
		from {
			transform: translateY(40%);
			opacity: 0;
		}
	}

	@keyframes sheet-pop {
		from {
			transform: translateY(12px) scale(0.97);
			opacity: 0;
		}
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sheet[open],
		.sheet[open]::backdrop {
			animation: none;
		}
	}
</style>
