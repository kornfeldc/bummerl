<script lang="ts">
	import Sheet from './sheet.svelte';
	import TableButton from './table-button.svelte';

	let { open, onconfirm, onclose }: { open: boolean; onconfirm: () => void; onclose: () => void } =
		$props();
</script>

<Sheet {open} title="Wirklich aufgeben?" {onclose} initialFocus="[data-keep-playing]">
	<p class="text">Die Partie ist dann verloren.</p>
	<div class="buttons">
		<TableButton variant="outline" data-keep-playing onclick={onclose}>Weiterspielen</TableButton>
		<TableButton variant="primary" onclick={onconfirm}>Aufgeben</TableButton>
	</div>
</Sheet>

<style>
	.text {
		margin: -4px 0 20px;
		font-size: 16px;
		line-height: 1.45;
		color: var(--muted-ink);
	}

	.buttons {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
</style>
