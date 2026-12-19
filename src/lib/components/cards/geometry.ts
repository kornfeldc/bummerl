// Card faces use a 250 × 400 viewBox (5:8). Double-headed art is drawn for the top half
// and repeated with a 180° rotation around the centre.
export const CARD_WIDTH = 250;
export const CARD_HEIGHT = 400;
export const CARD_RADIUS = 15;
export const CENTER_Y = CARD_HEIGHT / 2;

/** Inner border of the Doppeldeutsch cards. */
export const DD_FRAME = { x: 12, y: 12, width: 226, height: 376, radius: 7 };

/** Picture frame of the French court cards; the indices sit outside it. */
export const FR_FRAME = { x: 40, y: 16, width: 170, height: 368, radius: 4 };
