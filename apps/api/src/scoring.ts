import type { PlanTripRequest, PlannedRoute, RoutePreference } from "@waypoint/shared";

const preferenceWeights: Record<RoutePreference, { time: number; fuel: number; cost: number }> = {
  balanced: { time: 0.4, fuel: 0.2, cost: 0.4 },
  fastest: { time: 0.65, fuel: 0.15, cost: 0.2 },
  cheapest: { time: 0.2, fuel: 0.2, cost: 0.6 },
  eco: { time: 0.2, fuel: 0.6, cost: 0.2 },
};

const round = (value: number) => Math.round(value * 100) / 100;

interface ScoredRoute {
  route: PlannedRoute;
  score: number;
}

export function scoreRoutes(request: PlanTripRequest, routes: PlannedRoute[]): ScoredRoute[] {
  const mins = {
    etaMinutes: Math.min(...routes.map((route) => route.etaMinutes)),
    fuelUsedGallons: Math.min(...routes.map((route) => route.fuelUsedGallons)),
    totalTripCost: Math.min(...routes.map((route) => route.totalTripCost)),
  };

  const weights = preferenceWeights[request.preferences.priority];

  return routes
    .map((route) => {
      const rawScore =
        round(route.etaMinutes / mins.etaMinutes) * weights.time +
        round(route.fuelUsedGallons / mins.fuelUsedGallons) * weights.fuel +
        round(route.totalTripCost / mins.totalTripCost) * weights.cost;

      return {
        route,
        score: round(rawScore),
      };
    })
    .sort((left, right) => left.score - right.score);
}
