import { describe, expect, it } from 'vitest';
import { formatBummerlCount } from './model';

describe('formatBummerlCount', () => {
	it('shows nothing without a Bummerl', () => {
		expect(formatBummerlCount(0)).toBe('');
	});

	it('repeats the dot for up to four Bummerl', () => {
		expect(formatBummerlCount(1)).toBe('• ');
		expect(formatBummerlCount(4)).toBe('• • • • ');
	});

	it('shows the count with a single dot from five Bummerl', () => {
		expect(formatBummerlCount(5)).toBe('5•');
		expect(formatBummerlCount(12)).toBe('12•');
	});
});
