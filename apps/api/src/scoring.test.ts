import assert from "node:assert/strict";
import test from "node:test";
import type { PlanTripRequest } from "@waypoint/shared";
import { createMockRoutes } from "./mockRoutes.js";
import { scoreRoutes } from "./scoring.js";

const request: PlanTripRequest = {
  origin: "San Francisco, CA",
  destination: "Los Angeles, CA",
  vehicleProfile: {
    name: "2020 Toyota RAV4 Hybrid",
    powertrain: "hybrid",
    mpgCombined: 40,
    tankCapacityGallons: 14.5,
  },
  preferences: {
    priority: "balanced",
    fuelPricePerGallon: 4.89,
  },
};

test("scores routes deterministically and sorts ascending", () => {
  const firstRun = scoreRoutes(request, createMockRoutes(request));
  const secondRun = scoreRoutes(request, createMockRoutes(request));

  assert.deepEqual(firstRun, secondRun);
  assert.equal(firstRun.length, 3);
  assert.ok(firstRun[0].score <= firstRun[1].score);
  assert.ok(firstRun[1].score <= firstRun[2].score);
  assert.equal(firstRun[0].route.geometry.points.length, 5);
  assert.ok(firstRun.every(({ route }) => route.geometry.points[0] && route.geometry.points.at(-1)));
});
