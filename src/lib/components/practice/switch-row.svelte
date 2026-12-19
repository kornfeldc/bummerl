<script lang="ts">
	/** A labelled on/off switch row for the settings sheet. */
	let {
		label,
		description,
		checked,
		onchange
	}: {
		label: string;
		description: string;
		checked: boolean;
		onchange: (checked: boolean) => void;
	} = $props();

	const id = $props.id();
</script>

<div class="row">
	<div class="text">
		<label for={id} id="{id}-label">{label}</label>
		<p id="{id}-hint">{description}</p>
	</div>
	<button
		{id}
		type="button"
		role="switch"
		aria-checked={checked}
		aria-labelledby="{id}-label"
		aria-describedby="{id}-hint"
		class="switch"
		onclick={() => onchange(!checked)}
	>
		<span class="thumb"></span>
	</button>
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 0;
		border-top: 1px solid var(--line);
	}

	.text {
		min-width: 0;
	}

	label {
		display: block;
		font-size: 16px;
		font-weight: 650;
	}

	p {
		margin: 3px 0 0;
		font-size: 13px;
		line-height: 1.4;
		color: var(--muted-ink);
	}

	.switch {
		position: relative;
		flex: none;
		width: 56px;
		height: 44px;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: pointer;
	}

	.switch::before {
		content: '';
		position: absolute;
		inset: 8px 0;
		border-radius: 999px;
		background: var(--switch-off);
		transition: background 160ms ease;
	}

	.thumb {
		position: absolute;
		top: 11px;
		left: 3px;
		width: 22px;
		height: 22px;
		border-radius: 999px;
		background: #fffdf7;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
		transition: transform 180ms cubic-bezier(0.3, 0.9, 0.3, 1);
	}

	.switch[aria-checked='true']::before {
		background: var(--orange);
	}

	.switch[aria-checked='true'] .thumb {
		transform: translateX(28px);
	}

	.switch:focus-visible {
		outline: 2px solid var(--orange);
		outline-offset: 2px;
		border-radius: 999px;
	}

	@media (prefers-reduced-motion: reduce) {
		.switch::before,
		.thumb {
			transition: none;
		}
	}
</style>
