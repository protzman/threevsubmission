import { priorityToRGB } from "@/components/map/utils";

describe("priorityToRGB", () => {
	it("returns red for priority 5", () => {
		expect(priorityToRGB(5)).toEqual([255, 0, 0]);
	});

	it("returns orange for priority 4", () => {
		expect(priorityToRGB(4)).toEqual([255, 128, 0]);
	});

	it("returns yellow for priority 3", () => {
		expect(priorityToRGB(3)).toEqual([255, 255, 0]);
	});

	it("returns yellow-green for priority 2", () => {
		expect(priorityToRGB(2)).toEqual([128, 255, 0]);
	});

	it("returns green for priority 1", () => {
		expect(priorityToRGB(1)).toEqual([0, 255, 0]);
	});

	it("returns green (default) for unknown priority 99", () => {
		expect(priorityToRGB(99)).toEqual([0, 255, 0]);
	});

	it("returns green (default) for priority 0", () => {
		expect(priorityToRGB(0)).toEqual([0, 255, 0]);
	});
});
