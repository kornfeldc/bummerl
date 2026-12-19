/**
 * Card motion at the practice table. A face-up card is keyed by its `cardKey`; when one element
 * with a key leaves (`send`) while another with the same key arrives (`receive`), the new element
 * flies from the old one's place (hand → table, talon → hand, Atout tauschen). Without a partner,
 * a card flies from (`from`) or to (`to`) an anchor such as the talon or the winner's tricks.
 * Cards move at a fixed speed; with `prefers-reduced-motion` they appear without animation.
 */
import { cubicInOut, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

/** Pixels per millisecond. */
const SPEED = 1.5;
const MIN_FLIGHT_MS = 220;
const MAX_FLIGHT_MS = 560;

/** The usual flight time, for the controller's pauses. */
export const FLIGHT_MS = 420;

export function prefersReducedMotion(): boolean {
	try {
		return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
	} catch {
		return false;
	}
}

export type RectSource = () => DOMRect | null | undefined;

export interface FlightParams {
	key: string;
	/** Fallback origin for an arriving card without a partner. */
	from?: RectSource;
	/** Fallback target for a leaving card without a partner. */
	to?: RectSource;
	delay?: number;
}

function centre(rect: DOMRect) {
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function flightDuration(distance: number): number {
	return Math.round(Math.min(MAX_FLIGHT_MS, Math.max(MIN_FLIGHT_MS, distance / SPEED)));
}

function baseTransform(node: Element): string {
	const transform = getComputedStyle(node).transform;
	return transform === 'none' ? '' : transform;
}

/** Moves `node` between its own place and `other` (arriving: from `other`; leaving: to `other`). */
function fly(node: Element, other: DOMRect, arriving: boolean, delay = 0): TransitionConfig {
	const own = node.getBoundingClientRect();
	if (prefersReducedMotion() || own.width === 0 || other.width === 0) return { duration: 0 };
	const a = centre(own);
	const b = centre(other);
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const scale = Math.min(1.6, Math.max(0.25, other.width / own.width));
	const base = baseTransform(node);
	return {
		delay,
		duration: flightDuration(Math.hypot(dx, dy)),
		easing: arriving ? cubicOut : cubicInOut,
		css: (t, u) => {
			const s = t + u * scale;
			const fade = arriving ? 1 : Math.min(1, t * 4);
			return `transform: translate(${u * dx}px, ${u * dy}px) ${base} scale(${s}); opacity: ${fade};`;
		}
	};
}

function appear(delay = 0): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	return {
		delay,
		duration: 200,
		easing: cubicOut,
		css: (t) => `opacity: ${t}; transform: scale(${0.9 + t * 0.1});`
	};
}

/** A pair of keyed transitions, like Svelte's `crossfade`, tuned for cards. */
export function createFlights() {
	const leaving = new Map<string, { node: Element; rect: DOMRect }>();
	const arriving = new Map<string, Element>();

	function send(node: Element, params: FlightParams): () => TransitionConfig {
		const entry = { node, rect: node.getBoundingClientRect() };
		leaving.set(params.key, entry);
		return () => {
			try {
				if (arriving.has(params.key)) {
					// The arriving partner flies in from here; this copy disappears at once.
					entry.rect = node.getBoundingClientRect();
					return { duration: 0 };
				}
				leaving.delete(params.key);
				const target = params.to?.();
				return target ? fly(node, target, false, params.delay) : appear(params.delay);
			} catch {
				return { duration: 0 };
			}
		};
	}

	function receive(node: Element, params: FlightParams): () => TransitionConfig {
		arriving.set(params.key, node);
		return () => {
			try {
				arriving.delete(params.key);
				const partner = leaving.get(params.key);
				if (partner) {
					leaving.delete(params.key);
					const rect = partner.node.isConnected
						? partner.node.getBoundingClientRect()
						: partner.rect;
					return fly(node, rect.width > 0 ? rect : partner.rect, true, params.delay);
				}
				const origin = params.from?.();
				return origin ? fly(node, origin, true, params.delay) : appear(params.delay);
			} catch {
				return { duration: 0 };
			}
		};
	}

	return { send, receive };
}

export type Flights = ReturnType<typeof createFlights>;

/**
 * Named places on the table that cards fly from or to (talon, the computer's hand, trick piles).
 * Several elements may share a name (e.g. the side panel and the "Stiche" button); the first
 * visible one is used.
 */
export function createAnchors() {
	const elements = new Map<string, Set<HTMLElement>>();

	function rect(name: string): DOMRect | null {
		for (const element of elements.get(name) ?? []) {
			const box = element.getBoundingClientRect();
			if (box.width > 0 && box.height > 0) return box;
		}
		return null;
	}

	/** Svelte action: `use:anchors.mark={'talon'}`. */
	function mark(node: HTMLElement, name: string) {
		let current = name;
		const add = () => {
			if (!elements.has(current)) elements.set(current, new Set());
			elements.get(current)?.add(node);
		};
		add();
		return {
			update(next: string) {
				elements.get(current)?.delete(node);
				current = next;
				add();
			},
			destroy() {
				elements.get(current)?.delete(node);
			}
		};
	}

	return { rect, mark, source: (name: string) => () => rect(name) };
}

export type Anchors = ReturnType<typeof createAnchors>;
