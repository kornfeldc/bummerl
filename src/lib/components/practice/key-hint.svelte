<script lang="ts">
	/** A keyboard hint, shown only on large screens with a fine pointer. */
	let { key }: { key: string } = $props();
</script>

<kbd aria-hidden="true">{key}</kbd>

<style>
	kbd {
		display: none;
		padding: 3px 5px;
		border-radius: 5px;
		box-shadow: inset 0 0 0 1px currentColor;
		font:
			700 10px/1 ui-monospace,
			SFMono-Regular,
			Menlo,
			monospace;
		opacity: 0.6;
	}

	@media (min-width: 1100px) and (min-height: 760px) and (hover: hover) and (pointer: fine) {
		kbd {
			display: inline-block;
		}
	}
</style>
