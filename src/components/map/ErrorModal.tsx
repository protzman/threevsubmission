import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorModalProps {
	/** When true the modal is rendered; when false it returns null. */
	visible: boolean;
}

/**
 * Full-screen backdrop overlay displayed when the spatial worker reports
 * zero features loaded or an INIT_ERROR message. Prompts the user to run
 * the mock data generator script and refresh the page.
 *
 * @param visible - Render condition: true when not loading and no data found
 */
export function ErrorModal({ visible }: ErrorModalProps) {
	if (!visible) return null;

	return (
		<div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 backdrop-blur-md">
			<div className="bg-background border border-border p-8 rounded-3xl shadow-2xl max-w-md w-full mx-4 text-center space-y-6">
				<div className="flex justify-center">
					<div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center text-red-500">
						<Plus className="w-8 h-8 rotate-45" />
					</div>
				</div>
				<div className="space-y-2">
					<h3 className="text-2xl font-bold text-white">
						No Detection Data Found
					</h3>
					<p className="text-white/60">
						The spatial engine couldn't find an existing dataset. To get
						started, you need to generate mock detections.
					</p>
				</div>
				<div className="bg-white/5 border border-white/10 p-4 rounded-xl font-mono text-sm text-left">
					<p className="text-white/40 mb-2">
						{"// Run this in your terminal:"}
					</p>
					<p className="text-indigo-400">{"npm run generate"}</p>
				</div>
				<Button
					onClick={() => window.location.reload()}
					variant="secondary"
					className="w-full py-6 rounded-2xl font-bold"
				>
					Refresh Page
				</Button>
			</div>
		</div>
	);
}
