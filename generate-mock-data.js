import fs from "node:fs";
import { faker } from "@faker-js/faker";
import * as turf from "@turf/turf";

const args = process.argv.slice(2);
// Check for numeric flags in environment variables (npm passes -<number> as npm_config_<number>)
const envNumericKey = Object.keys(process.env).find(
	(key) =>
		key.startsWith("npm_config_") &&
		/^\d+$/.test(key.replace("npm_config_", "")),
);
const envNum = envNumericKey
	? parseInt(envNumericKey.replace("npm_config_", ""), 10)
	: null;

// Look for any argument that is numeric, even if it has leading dashes
const argNum = parseInt(
	args
		.find((arg) => /^-?\d+$/.test(arg.replace(/^-+/, "")))
		?.replace(/^-+/, ""),
	10,
);
const numFeatures = envNum || argNum || 10000;

async function generateData() {
	const counties = [
		"San Francisco, California",
		"San Mateo County, California",
		"Santa Clara County, California",
		"Alameda County, California",
		"Marin County, California",
	];

	const combinedFeatures = [];

	for (const name of counties) {
		const qUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(name)}&format=geojson&polygon_geojson=1`;
		console.log(`Fetching geometry for ${name}...`);
		const res = await fetch(qUrl, {
			headers: { "User-Agent": "three-v-mock-generator/1.0" },
		});
		const data = await res.json();
		if (data.features && data.features.length > 0) {
			// Find the first Polygon or MultiPolygon to ensure we get land boundary
			const boundary = data.features.find(
				(f) =>
					f.geometry.type === "Polygon" || f.geometry.type === "MultiPolygon",
			);
			if (boundary) {
				combinedFeatures.push(boundary);
			} else {
				console.warn(`No valid polygon found for ${name}`);
			}
		}
		// Respect API rate limits (Nominatim requests max 1 per second)
		await new Promise((r) => setTimeout(r, 1500));
	}

	const landCollection = turf.featureCollection(combinedFeatures);
	const bbox = turf.bbox(landCollection);

	const finalFeatures = [];
	let i = 0;
	console.log(
		`Generating ${numFeatures} detection boxes exclusively within valid land geometries...`,
	);

	while (finalFeatures.length < numFeatures) {
		const lon = bbox[0] + Math.random() * (bbox[2] - bbox[0]);
		const lat = bbox[1] + Math.random() * (bbox[3] - bbox[1]);
		const pt = turf.point([lon, lat]);

		// Check if inside any land multipolygon
		let inside = false;
		for (const land of combinedFeatures) {
			if (turf.booleanPointInPolygon(pt, land)) {
				inside = true;
				break;
			}
		}

		if (inside) {
			const dx = 0.00015;
			const dy = 0.00015;
			const priority = Math.floor(Math.random() * 5) + 1;

			finalFeatures.push({
				type: "Feature",
				properties: {
					id: faker.string.uuid(),
					title: `Detection #${i}`,
					description: faker.lorem.sentences(1),
					priority: priority,
					confidence: 0.5 + Math.random() * 0.5,
					timestamp: faker.date.recent({ days: 365 }).toISOString(),
					type: "mock",
				},
				geometry: {
					type: "Polygon",
					coordinates: [
						[
							[lon - dx, lat - dy],
							[lon + dx, lat - dy],
							[lon + dx, lat + dy],
							[lon - dx, lat + dy],
							[lon - dx, lat - dy],
						],
					],
				},
			});
			i++;
			if (i % 2000 === 0) console.log(`Generated ${i} points...`);
		}
	}

	const geojson = {
		type: "FeatureCollection",
		features: finalFeatures,
	};

	fs.writeFileSync("./public/detections.json", JSON.stringify(geojson));
	console.log(
		`Successfully generated public/detections.json with ${finalFeatures.length} features exclusively on land.`,
	);
}

generateData().catch(console.error);
