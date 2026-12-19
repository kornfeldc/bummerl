const CACHE_NAME = 'bummerl-offline-v3';

// Pages that work without network once visited: the local score sheet and the practice table.
const OFFLINE_PAGES = ['/offline', '/ueben'];

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	const wantsPage =
		event.request.mode === 'navigate' ||
		(event.request.headers.get('accept') ?? '').includes('text/html');
	const isOfflinePage = wantsPage && OFFLINE_PAGES.includes(url.pathname);
	// `/_app/` also covers the computer-player Web Worker chunk of the practice mode.
	const isStaticAsset =
		url.pathname.startsWith('/_app/') ||
		url.pathname.startsWith('/icons/') ||
		['script', 'style', 'image', 'font', 'worker'].includes(event.request.destination);

	if (
		event.request.method !== 'GET' ||
		url.origin !== self.location.origin ||
		(!isOfflinePage && !isStaticAsset)
	)
		return;

	event.respondWith(
		(async () => {
			try {
				const response = await fetch(event.request);
				if (response.ok) {
					const cache = await caches.open(CACHE_NAME);
					cache.put(event.request, response.clone());
				}
				return response;
			} catch {
				const cached = await caches.match(event.request, { ignoreVary: true });
				if (cached) return cached;
				throw new Error('Die angeforderte Seite ist noch nicht offline verfügbar.');
			}
		})()
	);
});
