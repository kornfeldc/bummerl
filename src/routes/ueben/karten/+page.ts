import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';

// Card sheet for reviewing the card art; only served by the dev server.
export const load = () => {
	if (!dev) error(404, 'Nicht gefunden');
};
