<script lang="ts" generics="T extends string">
	import { Check } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	/** A radio group drawn as tiles (native radio inputs, so keys and screen readers just work). */
	let {
		legend,
		name,
		options,
		value = $bindable(),
		columns = options.length,
		preview
	}: {
		legend: string;
		name: string;
		options: { value: T; title: string; detail?: string }[];
		value: T;
		columns?: number;
		preview?: Snippet<[T]>;
	} = $props();
</script>

<fieldset>
	<legend>{legend}</legend>
	<div class="tiles" style:--columns={columns}>
		{#each options as option (option.value)}
			<label class="tile" class:selected={value === option.value}>
				<input type="radio" {name} value={option.value} bind:group={value} />
				{#if preview}<span class="preview">{@render preview(option.value)}</span>{/if}
				<span class="title">{option.title}</span>
				{#if option.detail}<span class="detail">{option.detail}</span>{/if}
				<span class="check" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}

	.tiles {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 8px;
	}

	.tile {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 58px;
		padding: 10px 8px;
		border-radius: 14px;
		background: var(--paper);
		box-shadow: inset 0 0 0 1.5px var(--line);
		color: var(--ink);
		text-align: center;
		cursor: pointer;
		transition:
			box-shadow 140ms ease,
			background 140ms ease;
		-webkit-tap-highlight-color: transparent;
	}

	.tile.selected {
		background: var(--selected-bg);
		box-shadow: inset 0 0 0 2px var(--orange);
	}

	input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	.tile:has(input:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	.title {
		font-size: 15px;
		font-weight: 700;
		line-height: 1.2;
	}

	.detail {
		font-size: 12px;
		font-weight: 550;
		line-height: 1.25;
		color: var(--muted-ink);
	}

	.preview {
		display: block;
		margin-bottom: 6px;
	}

	.check {
		position: absolute;
		top: -6px;
		right: -6px;
		box-shadow: 0 0 0 2px var(--paper);
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		border-radius: 999px;
		background: var(--orange);
		color: var(--on-orange);
		opacity: 0;
		transform: scale(0.6);
		transition:
			opacity 140ms ease,
			transform 140ms ease;
	}

	.selected .check {
		opacity: 1;
		transform: none;
	}

	@media (hover: hover) and (pointer: fine) {
		.tile:not(.selected):hover {
			box-shadow: inset 0 0 0 1.5px var(--line-strong);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tile,
		.check {
			transition: none;
		}
	}
</style>
