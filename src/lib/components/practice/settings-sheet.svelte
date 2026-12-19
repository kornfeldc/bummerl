<script lang="ts">
	import { BookOpen, ChevronRight } from '@lucide/svelte';
	import type { PracticeSettings } from '$lib/practice/storage';
	import Sheet from './sheet.svelte';
	import SwitchRow from './switch-row.svelte';

	let {
		open,
		settings,
		onchange,
		onclose,
		onrules
	}: {
		open: boolean;
		settings: PracticeSettings;
		onchange: (settings: PracticeSettings) => void;
		onclose: () => void;
		/** Opens the Dreierschnapsen rules; the link shows only when given. */
		onrules?: () => void;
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
	{#if onrules}
		<button type="button" class="rules" onclick={onrules}>
			<BookOpen size={19} strokeWidth={2.1} />
			<span>Regeln für Dreierschnapsen</span>
			<ChevronRight size={18} strokeWidth={2.2} class="ml-auto" />
		</button>
	{/if}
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

	.rules {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		min-height: 48px;
		margin-top: 14px;
		padding: 0 14px;
		border: 0;
		border-radius: 14px;
		background: var(--paper-sunk);
		box-shadow: inset 0 0 0 1px var(--line);
		color: var(--ink);
		font: inherit;
		font-size: 15px;
		font-weight: 650;
		text-align: left;
		cursor: pointer;
	}

	.rules:focus-visible {
		outline: 2px solid var(--orange);
		outline-offset: 2px;
	}

	@media (hover: hover) and (pointer: fine) {
		.rules:hover {
			background: var(--paper-hover);
		}
	}
</style>
