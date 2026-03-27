import cors from "cors";
import express from "express";
import {
  createVehicleLookup,
  type PlanTripRequest,
  type PlanTripResponse,
} from "@waypoint/shared";
import { createMockRoutes } from "./mockRoutes.js";
import { scoreRoutes } from "./scoring.js";

const app = express();
const port = 3001;
const vehicleLookup = createVehicleLookup();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
});

app.post("/api/plan", (request, response) => {
  const payload = request.body as PlanTripRequest;

  if (!payload.origin || !payload.destination || !payload.vehicleProfile?.name) {
    response.status(400).json({ message: "Origin, destination, and vehicle are required." });
    return;
  }

  const resolvedVehicle = vehicleLookup.resolveProfile(payload.vehicleProfile).vehicleProfile;
  const plannedTrip: PlanTripRequest = {
    ...payload,
    vehicleProfile: resolvedVehicle ?? payload.vehicleProfile,
  };
  const rankedRoutes = scoreRoutes(plannedTrip, createMockRoutes(plannedTrip));
  const [selectedRoute, ...alternateRoutes] = rankedRoutes.map(({ route }) => route);

  if (!selectedRoute) {
    response.status(500).json({ message: "No routes were generated." });
    return;
  }

  const result: PlanTripResponse = {
    trip: plannedTrip,
    selectedRoute,
    alternateRoutes,
    generatedAt: new Date().toISOString(),
  };

  response.json(result);
});

app.get("/api/vehicles", (_request, response) => {
  response.json({ vehicles: vehicleLookup.list() });
});

app.listen(port, () => {
  console.log(`Waypoint API listening on http://localhost:${port}`);
});
