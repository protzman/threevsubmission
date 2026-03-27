import { render, screen } from "@testing-library/react";
import { LoadingOverlay } from "@/components/map/LoadingOverlay";

describe("LoadingOverlay", () => {
	it("renders the loading text", () => {
		render(<LoadingOverlay isLoading={true} />);
		expect(screen.getByText("Loading Detections...")).toBeInTheDocument();
	});

	it("has opacity-100 class and no pointer-events-none when loading", () => {
		const { container } = render(<LoadingOverlay isLoading={true} />);
		const overlay = container.firstChild as HTMLElement;
		expect(overlay).toHaveClass("opacity-100");
		expect(overlay).not.toHaveClass("opacity-0");
		expect(overlay).not.toHaveClass("pointer-events-none");
	});

	it("has opacity-0 and pointer-events-none when not loading", () => {
		const { container } = render(<LoadingOverlay isLoading={false} />);
		const overlay = container.firstChild as HTMLElement;
		expect(overlay).toHaveClass("opacity-0");
		expect(overlay).toHaveClass("pointer-events-none");
	});

	it("renders the spinner element", () => {
		const { container } = render(<LoadingOverlay isLoading={true} />);
		expect(container.querySelector(".animate-spin")).toBeInTheDocument();
	});
});
