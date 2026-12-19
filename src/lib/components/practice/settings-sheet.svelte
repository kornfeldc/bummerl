<script lang="ts">
	import type { PracticeSettings } from '$lib/practice/storage';
	import Sheet from './sheet.svelte';
	import SwitchRow from './switch-row.svelte';

	let {
		open,
		settings,
		onchange,
		onclose
	}: {
		open: boolean;
		settings: PracticeSettings;
		onchange: (settings: PracticeSettings) => void;
		onclose: () => void;
	} = $props();
</script>

<Sheet {open} title="Einstellungen" eyebrow="Auf diesem Gerät" {onclose}>
	<SwitchRow
		label="Töne"
		description="Ein kurzes Klicken, wenn Karten auf den Tisch kommen."
		checked={settings.sound}
		onchange={(sound) => onchange({ ...settings, sound })}
	/>
	<SwitchRow
		label="Karten automatisch sortieren"
		description="Atout zuerst, dann abwechselnd rote und dunkle Farben, vom Ass bis zum Unter."
		checked={settings.autoSort}
		onchange={(autoSort) => onchange({ ...settings, autoSort })}
	/>
	<p class="hint">
		Karten lassen sich jederzeit umsortieren: Karte gedrückt halten oder mit der Maus ziehen.
	</p>
</Sheet>

<style>
	.hint {
		margin: 6px 0 0;
		padding-top: 14px;
		border-top: 1px solid var(--line);
		font-size: 13px;
		line-height: 1.45;
		color: var(--muted-ink);
	}
</style>
