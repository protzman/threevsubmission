import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FeatureDetailCard } from "@/components/map/FeatureDetailCard";
import type { DetectionsFeature } from "@/types/detections";

const mockFeature: DetectionsFeature = {
	type: "Feature",
	geometry: { type: "Point", coordinates: [-122.4, 37.74] },
	properties: {
		id: "abc-123-def",
		title: "Detection #42",
		description: "A suspicious structure near the coast.",
		priority: 4,
		confidence: 0.876,
		timestamp: "2024-06-15T10:30:00Z",
	},
};

describe("FeatureDetailCard", () => {
	it("renders the feature title", () => {
		render(<FeatureDetailCard feature={mockFeature} onClose={() => {}} />);
		expect(screen.getByText("Detection #42")).toBeInTheDocument();
	});

	it("renders the feature description", () => {
		render(<FeatureDetailCard feature={mockFeature} onClose={() => {}} />);
		expect(
			screen.getByText("A suspicious structure near the coast."),
		).toBeInTheDocument();
	});

	it("renders the feature ID", () => {
		render(<FeatureDetailCard feature={mockFeature} onClose={() => {}} />);
		expect(screen.getByText(/abc-123-def/)).toBeInTheDocument();
	});

	it("renders the confidence as a formatted percentage", () => {
		render(<FeatureDetailCard feature={mockFeature} onClose={() => {}} />);
		// 0.876 * 100 = 87.6%
		expect(screen.getByText(/87\.6%/)).toBeInTheDocument();
	});

	it("renders the priority value", () => {
		render(<FeatureDetailCard feature={mockFeature} onClose={() => {}} />);
		expect(screen.getByText("4")).toBeInTheDocument();
	});

	it("calls onClose when the close button is clicked", async () => {
		const user = userEvent.setup();
		const onClose = vi.fn();
		render(<FeatureDetailCard feature={mockFeature} onClose={onClose} />);
		await user.click(screen.getByRole("button"));
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("renders fallback title when title is empty", () => {
		const noTitle = {
			...mockFeature,
			properties: { ...mockFeature.properties, title: "" },
		};
		render(<FeatureDetailCard feature={noTitle} onClose={() => {}} />);
		expect(screen.getByText("Detection")).toBeInTheDocument();
	});

	it("renders fallback description when description is empty", () => {
		const noDesc = {
			...mockFeature,
			properties: { ...mockFeature.properties, description: "" },
		};
		render(<FeatureDetailCard feature={noDesc} onClose={() => {}} />);
		expect(screen.getByText("No description available.")).toBeInTheDocument();
	});
});
