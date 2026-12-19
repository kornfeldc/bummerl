/**
 * Makes `/ueben` playable offline after one visit. The service worker caches `/_app/` assets and the
 * `/ueben` page as they are fetched; on a first visit the page loads before the worker controls it,
 * so once it does, the assets this page already uses (and the computer-player workers of both
 * games, which only load on demand) are fetched again through it.
 */
import dreierWorkerUrl from '$lib/dreier/ai/worker?worker&url';
import computerWorkerUrl from '$lib/schnapsen/ai/worker?worker&url';

function warm(): void {
	const urls = new Set<string>([computerWorkerUrl, dreierWorkerUrl]);
	for (const entry of performance.getEntriesByType('resource')) {
		try {
			const url = new URL(entry.name);
			if (url.origin === location.origin && url.pathname.startsWith('/_app/')) {
				urls.add(url.pathname + url.search);
			}
		} catch {
			// Ignore unusual entries.
		}
	}
	for (const url of urls) fetch(url).catch(() => {});
	fetch(location.pathname, { headers: { accept: 'text/html' } }).catch(() => {});
}

export function warmOfflineCache(): void {
	try {
		if (!('serviceWorker' in navigator) || !navigator.onLine) return;
		if (navigator.serviceWorker.controller) warm();
		else navigator.serviceWorker.addEventListener('controllerchange', warm, { once: true });
	} catch {
		// Offline support is best effort.
	}
}
