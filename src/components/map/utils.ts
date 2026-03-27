/**
 * priorityToRGB
 *
 * Helper format function mapping analytical priority scores (1-5)
 * to RGB arrays used extensively by Deck.gl `getColor` methods.
 *
 * @param priority - Numeric priority/priority assessment score (e.g. 5 = critical/red)
 * @returns A tuple of `[r, g, b]` corresponding to the priority level
 */
export const priorityToRGB = (priority: number): [number, number, number] => {
	switch (priority) {
		case 5:
			return [255, 0, 0]; // Red
		case 4:
			return [255, 128, 0]; // Orange
		case 3:
			return [255, 255, 0]; // Yellow
		case 2:
			return [128, 255, 0]; // Yellow-Green
		default:
			return [0, 255, 0]; // Green
	}
};
