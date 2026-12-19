/**
 * Card motion at the practice table. A face-up card is keyed by its `cardKey`; when one element
 * with a key leaves (`send`) while another with the same key arrives (`receive`), the new element
 * flies from the old one's place (hand → table, talon → hand, Atout tauschen). Without a partner,
 * a card flies from (`from`) or to (`to`) an anchor such as the talon or the winner's tricks.
 * Cards move at a fixed speed, start gently, lift a little mid-flight and land softly. A card
 * played to the trick (`quick`) moves at the brisker pace of a real throw. With
 * `prefers-reduced-motion` cards appear without animation.
 */
import { cubicInOut, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

interface Pace {
	/** Pixels per millisecond. */
	speed: number;
	min: number;
	max: number;
}

const GLIDE: Pace = { speed: 1.1, min: 300, max: 720 };
const QUICK: Pace = { speed: 1.5, min: 220, max: 560 };
/** How much a gliding card grows mid-flight, as if lifted off the table. */
const LIFT = 0.05;

/** The usual flight time, for the controller's pauses. */
export const FLIGHT_MS = 540;
/** The usual flight time of a card played to the trick. */
export const PLAY_FLIGHT_MS = 420;
/** A finished trick's cards leave one after another, this far apart. */
export const SWEEP_STAGGER_MS = 70;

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
	/** A card played to the trick: the brisker pace, without the lift. */
	quick?: boolean;
}

function centre(rect: DOMRect) {
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function flightDuration(distance: number, pace: Pace): number {
	return Math.round(Math.min(pace.max, Math.max(pace.min, distance / pace.speed)));
}

/** Arriving cards: a softer start than `cubicOut`, with the same gentle landing. */
function glide(t: number): number {
	return (cubicInOut(t) + cubicOut(t)) / 2;
}

function baseTransform(node: Element): string {
	const transform = getComputedStyle(node).transform;
	return transform === 'none' ? '' : transform;
}

/** Moves `node` between its own place and `other` (arriving: from `other`; leaving: to `other`). */
function fly(
	node: Element,
	other: DOMRect,
	arriving: boolean,
	delay = 0,
	quick = false
): TransitionConfig {
	const own = node.getBoundingClientRect();
	if (prefersReducedMotion() || own.width === 0 || other.width === 0) return { duration: 0 };
	const a = centre(own);
	const b = centre(other);
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const scale = Math.min(1.6, Math.max(0.25, other.width / own.width));
	const base = baseTransform(node);
	const lift = quick ? 0 : LIFT;
	return {
		delay,
		duration: flightDuration(Math.hypot(dx, dy), quick ? QUICK : GLIDE),
		easing: arriving ? (quick ? cubicOut : glide) : cubicInOut,
		css: (t, u) => {
			const s = (t + u * scale) * (1 + lift * Math.sin(Math.PI * t));
			const fade = arriving ? 1 : Math.min(1, t * 4);
			return `transform: translate(${u * dx}px, ${u * dy}px) ${base} scale(${s}); opacity: ${fade};`;
		}
	};
}

function appear(delay = 0): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	return {
		delay,
		duration: 260,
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
				return target ? fly(node, target, false, params.delay, params.quick) : appear(params.delay);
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
					const from = rect.width > 0 ? rect : partner.rect;
					return fly(node, from, true, params.delay, params.quick);
				}
				const origin = params.from?.();
				return origin ? fly(node, origin, true, params.delay, params.quick) : appear(params.delay);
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
