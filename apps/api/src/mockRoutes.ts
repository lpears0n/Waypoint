import type { PlanTripRequest, PlannedRoute, RoutePoint } from "@waypoint/shared";

const round = (value: number) => Math.round(value * 100) / 100;
const roundCoord = (value: number) => Math.round(value * 10000) / 10000;

function stableHash(input: string) {
  let hash = 0;

  for (const char of input) {
    hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  }

  return hash;
}

function coordinateFromPlace(place: string, axis: "lat" | "lng"): number {
  const hash = stableHash(`${axis}:${place}`);

  if (axis === "lat") {
    return roundCoord(25 + (hash % 2300) / 100);
  }

  return roundCoord(-124 + (hash % 5700) / 100);
}

function interpolatePoint(start: RoutePoint, end: RoutePoint, ratio: number): RoutePoint {
  return {
    lat: roundCoord(start.lat + (end.lat - start.lat) * ratio),
    lng: roundCoord(start.lng + (end.lng - start.lng) * ratio),
  };
}

function offsetPoint(point: RoutePoint, latOffset: number, lngOffset: number): RoutePoint {
  return {
    lat: roundCoord(point.lat + latOffset),
    lng: roundCoord(point.lng + lngOffset),
  };
}

function buildGeometry(
  origin: string,
  destination: string,
  variantIndex: number,
  seed: number,
): RoutePoint[] {
  const start = {
    lat: coordinateFromPlace(origin, "lat"),
    lng: coordinateFromPlace(origin, "lng"),
  };
  const end = {
    lat: coordinateFromPlace(destination, "lat"),
    lng: coordinateFromPlace(destination, "lng"),
  };
  const midpoint = interpolatePoint(start, end, 0.5);
  const quarter = interpolatePoint(start, end, 0.28);
  const threeQuarter = interpolatePoint(start, end, 0.74);
  const direction = variantIndex - 1;
  const baseLatOffset = (((seed >> (variantIndex + 1)) % 7) - 3) * 0.18;
  const baseLngOffset = (((seed >> (variantIndex + 4)) % 9) - 4) * 0.22;

  return [
    start,
    offsetPoint(quarter, baseLatOffset * 0.35 + direction * 0.08, baseLngOffset * -0.25),
    offsetPoint(midpoint, baseLatOffset + direction * 0.24, baseLngOffset + direction * 0.18),
    offsetPoint(threeQuarter, baseLatOffset * 0.45 + direction * -0.06, baseLngOffset * 0.2),
    end,
  ];
}

export function createMockRoutes(request: PlanTripRequest): PlannedRoute[] {
  const { origin, destination, vehicleProfile, preferences } = request;
  const seed = stableHash(`${origin}|${destination}|${vehicleProfile.name}`);
  const baseDistance = 120 + (seed % 90);
  const trafficFactor = 1 + ((seed % 7) - 3) * 0.015;
  const fuelPrice = preferences.fuelPricePerGallon;

  const variants = [
    {
      id: "fastest",
      name: "Express Tollway",
      distanceMultiplier: 0.98,
      speedMph: 66,
      tollCost: 14 + (seed % 4),
    },
    {
      id: "balanced",
      name: "Mainline Route",
      distanceMultiplier: 1,
      speedMph: 58,
      tollCost: 4 + ((seed >> 1) % 3),
    },
    {
      id: "efficient",
      name: "Fuel Saver Route",
      distanceMultiplier: 1.08,
      speedMph: 52,
      tollCost: 0,
    },
  ] as const;

  return variants.map((variant, index) => {
    const distanceMiles = round(baseDistance * variant.distanceMultiplier);
    const etaMinutes = round((distanceMiles / variant.speedMph) * 60 * trafficFactor + index * 4);
    const mpgAdjustment = variant.id === "efficient" ? 1.08 : variant.id === "fastest" ? 0.94 : 1;
    const effectiveMpg = vehicleProfile.mpgCombined * mpgAdjustment;
    const fuelUsedGallons = round(distanceMiles / effectiveMpg);
    const estimatedFuelCost = round(fuelUsedGallons * fuelPrice);
    const totalTripCost = round(estimatedFuelCost + variant.tollCost);
    const geometry = buildGeometry(origin, destination, index, seed);

    return {
      id: variant.id,
      label: variant.name,
      distanceMiles,
      etaMinutes,
      fuelUsedGallons,
      estimatedFuelCost,
      tollCost: variant.tollCost,
      totalTripCost,
      geometry: {
        points: geometry,
      },
    };
  });
}
