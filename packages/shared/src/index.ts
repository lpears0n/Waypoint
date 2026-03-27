export type RoutePreference = "balanced" | "fastest" | "cheapest" | "eco";
export type {
  VehicleCatalogEntry,
  VehicleDataProvider,
  VehicleDataSource,
  VehicleLookup,
  VehicleLookupMatchType,
  VehicleLookupQuery,
  VehicleLookupResult,
  VehiclePowertrain,
  VehicleProfile,
} from "./vehicles.js";
export {
  createSeedVehicleDataSource,
  createVehicleLookup,
  seedVehicleCatalog,
  seedVehicleProfiles,
} from "./vehicles.js";

import type { VehicleProfile } from "./vehicles.js";

export interface TripPreferences {
  priority: RoutePreference;
  fuelPricePerGallon: number;
}

export interface PlanTripRequest {
  origin: string;
  destination: string;
  vehicleProfile: VehicleProfile;
  preferences: TripPreferences;
}

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface RouteGeometry {
  points: RoutePoint[];
}

export interface PlannedRoute {
  id: string;
  label: string;
  distanceMiles: number;
  etaMinutes: number;
  fuelUsedGallons: number;
  estimatedFuelCost: number;
  tollCost: number;
  totalTripCost: number;
  geometry: RouteGeometry;
}

export interface PlanTripResponse {
  trip: PlanTripRequest;
  selectedRoute: PlannedRoute;
  alternateRoutes: PlannedRoute[];
  generatedAt: string;
}
