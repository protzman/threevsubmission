import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DetectionsFeature } from "@/types/detections";
import { Badge } from "../ui/badge";
import { priorityToRGB } from "./utils";

interface FeatureDetailCardProps {
	feature: DetectionsFeature;
	onClose: () => void;
}

/**
 * FeatureDetailCard
 *
 * A glassmorphism styled UI card displaying the detailed attributes
 * of a specifically selected spatial detection feature.
 *
 * @param feature - The GeoJSON point/box feature selected by the user
 * @param onClose - Callback function triggered when the exit icon is clicked
 */
export function FeatureDetailCard({
	feature,
	onClose,
}: FeatureDetailCardProps) {
	return (
		<div className="p-4 flex-none border-t border-border">
			<div className="flex justify-between items-start mb-2">
				<h3 className="font-bold">
					{feature.properties?.title || "Detection"}
				</h3>
				<Button
					variant="ghost"
					size="icon"
					className="h-6 w-6 text-white hover:bg-white/20 -mr-2 -mt-2"
					onClick={onClose}
				>
					<X className="h-4 w-4" />
				</Button>
			</div>
			<p className="text-sm mb-4 line-clamp-3">
				{feature.properties?.description || "No description available."}
			</p>
			<div className="flex flex-col space-y-1 mb-4 text-xs text-white/70">
				<span className="truncate">ID: {String(feature.properties?.id)}</span>
				{typeof feature.properties?.timestamp === "string" && (
					<span>
						Time: {new Date(feature.properties.timestamp).toLocaleString()}
					</span>
				)}
			</div>
			<div className="flex justify-between text-sm mt-4">
				<Badge variant="secondary">
					<span>Priority:</span>
					<div
						className="w-2 h-2 rounded-full shrink-0"
						style={{
							backgroundColor: `rgb(${priorityToRGB(Number(feature.properties?.priority) || 1).join(",")})`,
						}}
					/>
					<span>{String(feature.properties?.priority)}</span>
				</Badge>
				<Badge variant="secondary">
					<span>Confidence:</span>
					{(Number(feature.properties?.confidence) * 100).toFixed(1)}%
				</Badge>
			</div>
		</div>
	);
}
