export type VehicleDataProvider = "seed" | "fueleconomy.gov";

export interface VehicleCatalogEntry {
  id: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  displayName: string;
  powertrain: VehiclePowertrain;
  fuelEconomy: {
    combinedMpg: number;
    cityMpg?: number;
    highwayMpg?: number;
  };
  tankCapacityGallons: number;
  source: {
    provider: VehicleDataProvider;
    externalId?: string;
  };
}

export interface VehicleLookupQuery {
  year?: number;
  make?: string;
  model?: string;
  trim?: string;
  name?: string;
  powertrain?: VehiclePowertrain;
}

export type VehicleLookupMatchType = "exact" | "fallback" | "none";

export interface VehicleLookupResult {
  matchType: VehicleLookupMatchType;
  query: VehicleLookupQuery;
  vehicle: VehicleCatalogEntry | null;
  vehicleProfile: VehicleProfile | null;
}

export interface VehicleDataSource {
  lookupVehicle(query: VehicleLookupQuery): VehicleLookupResult;
  listVehicles(): VehicleCatalogEntry[];
}

export interface VehicleLookup {
  find(query: VehicleLookupQuery): VehicleLookupResult;
  resolveProfile(profile: VehicleProfile): VehicleLookupResult;
  list(): VehicleCatalogEntry[];
}

export type VehiclePowertrain = "hybrid" | "ice";

export interface VehicleProfile {
  name: string;
  powertrain: VehiclePowertrain;
  mpgCombined: number;
  tankCapacityGallons: number;
}

const seedVehicles: VehicleCatalogEntry[] = [
  {
    id: "toyota-rav4-hybrid-2020",
    year: 2020,
    make: "Toyota",
    model: "RAV4",
    trim: "Hybrid",
    displayName: "2020 Toyota RAV4 Hybrid",
    powertrain: "hybrid",
    fuelEconomy: { combinedMpg: 40, cityMpg: 41, highwayMpg: 38 },
    tankCapacityGallons: 14.5,
    source: { provider: "seed" },
  },
  {
    id: "toyota-camry-hybrid-2021",
    year: 2021,
    make: "Toyota",
    model: "Camry",
    trim: "Hybrid LE",
    displayName: "2021 Toyota Camry Hybrid LE",
    powertrain: "hybrid",
    fuelEconomy: { combinedMpg: 52, cityMpg: 51, highwayMpg: 53 },
    tankCapacityGallons: 13.2,
    source: { provider: "seed" },
  },
  {
    id: "honda-cr-v-2021",
    year: 2021,
    make: "Honda",
    model: "CR-V",
    trim: "EX",
    displayName: "2021 Honda CR-V EX",
    powertrain: "ice",
    fuelEconomy: { combinedMpg: 30, cityMpg: 28, highwayMpg: 34 },
    tankCapacityGallons: 14,
    source: { provider: "seed" },
  },
  {
    id: "honda-accord-hybrid-2022",
    year: 2022,
    make: "Honda",
    model: "Accord",
    trim: "Hybrid Sport",
    displayName: "2022 Honda Accord Hybrid Sport",
    powertrain: "hybrid",
    fuelEconomy: { combinedMpg: 44, cityMpg: 46, highwayMpg: 41 },
    tankCapacityGallons: 12.8,
    source: { provider: "seed" },
  },
  {
    id: "ford-f-150-2021",
    year: 2021,
    make: "Ford",
    model: "F-150",
    trim: "XLT",
    displayName: "2021 Ford F-150 XLT",
    powertrain: "ice",
    fuelEconomy: { combinedMpg: 22, cityMpg: 20, highwayMpg: 24 },
    tankCapacityGallons: 26,
    source: { provider: "seed" },
  },
  {
    id: "subaru-outback-2020",
    year: 2020,
    make: "Subaru",
    model: "Outback",
    trim: "Premium",
    displayName: "2020 Subaru Outback Premium",
    powertrain: "ice",
    fuelEconomy: { combinedMpg: 29, cityMpg: 26, highwayMpg: 33 },
    tankCapacityGallons: 18.5,
    source: { provider: "seed" },
  },
];

const normalizeText = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ");
const normalizeCompact = (value: string) => normalizeText(value).replace(/\s+/g, "");

function toVehicleProfile(vehicle: VehicleCatalogEntry): VehicleProfile {
  return {
    name: vehicle.displayName,
    powertrain: vehicle.powertrain,
    mpgCombined: vehicle.fuelEconomy.combinedMpg,
    tankCapacityGallons: vehicle.tankCapacityGallons,
  };
}

function parseVehicleName(name: string): VehicleLookupQuery {
  const normalized = normalizeText(name);
  const yearMatch = normalized.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? Number(yearMatch[0]) : undefined;
  const compactName = normalizeCompact(name);
  const matchedVehicle = seedVehicles.find((vehicle) =>
    compactName.includes(normalizeCompact(vehicle.displayName)),
  );

  if (matchedVehicle) {
    return {
      year: matchedVehicle.year,
      make: matchedVehicle.make,
      model: matchedVehicle.model,
      trim: matchedVehicle.trim,
      name,
    };
  }

  const tokens = normalized.split(" ").filter(Boolean);
  const yearlessTokens = tokens.filter((token) => !/^(19|20)\d{2}$/.test(token));

  return {
    year,
    make: yearlessTokens[0],
    model: yearlessTokens[1],
    trim: yearlessTokens.slice(2).join(" ") || undefined,
    name,
  };
}

function scoreCandidate(vehicle: VehicleCatalogEntry, query: VehicleLookupQuery) {
  const normalizedName = query.name ? normalizeText(query.name) : "";
  const normalizedDisplayName = normalizeText(vehicle.displayName);
  const normalizedTrim = query.trim ? normalizeText(query.trim) : "";
  const exactCoreMatch =
    normalizeText(query.make ?? "") === normalizeText(vehicle.make) &&
    normalizeText(query.model ?? "") === normalizeText(vehicle.model) &&
    query.year === vehicle.year;

  let score = 0;

  if (normalizeText(query.make ?? "") === normalizeText(vehicle.make)) {
    score += 50;
  }

  if (normalizeText(query.model ?? "") === normalizeText(vehicle.model)) {
    score += 80;
  }

  if (query.year === vehicle.year) {
    score += 120;
  } else if (query.year) {
    score += Math.max(0, 20 - Math.abs(query.year - vehicle.year) * 4);
  }

  if (query.powertrain && query.powertrain === vehicle.powertrain) {
    score += 15;
  }

  if (normalizedTrim && normalizedDisplayName.includes(normalizedTrim)) {
    score += 10;
  }

  if (normalizedName && normalizedName.includes(normalizedDisplayName)) {
    score += 40;
  }

  return { exactCoreMatch, score };
}

export function createSeedVehicleDataSource(
  vehicles: VehicleCatalogEntry[] = seedVehicles,
): VehicleDataSource {
  return {
    lookupVehicle(query) {
      const enrichedQuery = query.name ? { ...parseVehicleName(query.name), ...query } : query;
      const ranked = vehicles
        .map((vehicle) => ({ vehicle, ...scoreCandidate(vehicle, enrichedQuery) }))
        .filter(({ score }) => score > 0)
        .sort((left, right) => {
          if (right.score !== left.score) {
            return right.score - left.score;
          }

          return left.vehicle.id.localeCompare(right.vehicle.id);
        });

      const selected = ranked[0]?.vehicle ?? null;
      const matchType = ranked[0]?.exactCoreMatch
        ? "exact"
        : selected
          ? "fallback"
          : "none";

      return {
        matchType,
        query: enrichedQuery,
        vehicle: selected,
        vehicleProfile: selected ? toVehicleProfile(selected) : null,
      };
    },
    listVehicles() {
      return [...vehicles];
    },
  };
}

export function createVehicleLookup(dataSource: VehicleDataSource = createSeedVehicleDataSource()): VehicleLookup {
  return {
    find(query) {
      return dataSource.lookupVehicle(query);
    },
    resolveProfile(profile) {
      const match = dataSource.lookupVehicle({
        name: profile.name,
        powertrain: profile.powertrain,
      });

      if (match.vehicleProfile) {
        return match;
      }

      return {
        matchType: "none",
        query: { name: profile.name, powertrain: profile.powertrain },
        vehicle: null,
        vehicleProfile: profile,
      };
    },
    list() {
      return dataSource.listVehicles();
    },
  };
}

// Future FuelEconomy.gov imports should implement `VehicleDataSource` and hydrate
// the same `VehicleCatalogEntry` shape so the app keeps a stable adapter boundary.
export const seedVehicleCatalog = seedVehicles.map((vehicle) => ({ ...vehicle }));
export const seedVehicleProfiles = seedVehicles.map(toVehicleProfile);
