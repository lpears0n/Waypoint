import { useState } from "react";
import {
  seedVehicleProfiles,
  type PlannedRoute,
  type PlanTripRequest,
  type PlanTripResponse,
  type RoutePoint,
  type RoutePreference,
  type VehiclePowertrain,
} from "@waypoint/shared";

const apiBaseUrl = "http://localhost:3001";

const defaultRequest: PlanTripRequest = {
  origin: "San Francisco, CA",
  destination: "Los Angeles, CA",
  vehicleProfile: seedVehicleProfiles[0],
  preferences: {
    priority: "balanced",
    fuelPricePerGallon: 4.89,
  },
};

const preferenceOptions: { value: RoutePreference; label: string }[] = [
  { value: "balanced", label: "Balanced" },
  { value: "fastest", label: "Fastest" },
  { value: "cheapest", label: "Cheapest" },
  { value: "eco", label: "Eco" },
];

const powertrains: VehiclePowertrain[] = ["hybrid", "ice"];

function formatEta(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

// ─── SVG helpers ──────────────────────────────────────────────────────────────

const f = (n: number) => n.toFixed(1);

/** Catmull-Rom → cubic Bezier smooth curve through projected points */
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return "";
  if (pts.length === 2) {
    return `M ${f(pts[0].x)} ${f(pts[0].y)} L ${f(pts[1].x)} ${f(pts[1].y)}`;
  }
  let d = `M ${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${f(cp1x)} ${f(cp1y)}, ${f(cp2x)} ${f(cp2y)}, ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

// ─── Route map ────────────────────────────────────────────────────────────────

function RouteMap({
  selectedRoute,
  alternateRoutes,
  originLabel,
  destLabel,
}: {
  selectedRoute: PlannedRoute;
  alternateRoutes: PlannedRoute[];
  originLabel: string;
  destLabel: string;
}) {
  const allRoutes = [selectedRoute, ...alternateRoutes];
  const allPoints: RoutePoint[] = allRoutes.flatMap((r) => r.geometry.points);

  const lats = allPoints.map((p) => p.lat);
  const lngs = allPoints.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const W = 800, H = 500, pad = 90;
  const latRange = maxLat - minLat || 1;
  const lngRange = maxLng - minLng || 1;

  function project(p: RoutePoint): { x: number; y: number } {
    return {
      x: pad + ((p.lng - minLng) / lngRange) * (W - 2 * pad),
      y: H - pad - ((p.lat - minLat) / latRange) * (H - 2 * pad),
    };
  }

  const selectedPts = selectedRoute.geometry.points.map(project);
  const selectedPath = smoothPath(selectedPts);
  const originPt = project(selectedRoute.geometry.points[0]);
  const destPt = project(selectedRoute.geometry.points[selectedRoute.geometry.points.length - 1]);

  const originAnchor = originPt.x > W * 0.55 ? "end" : "start";
  const destAnchor = destPt.x > W * 0.55 ? "end" : "start";
  const originXOff = originAnchor === "end" ? -18 : 18;
  const destXOff = destAnchor === "end" ? -18 : 18;
  const originYOff = originPt.y > H * 0.6 ? -20 : 26;
  const destYOff = destPt.y > H * 0.6 ? -20 : 26;

  return (
    <svg
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid meet"
      className="route-svg"
      aria-hidden="true"
    >
      <defs>
        <pattern id="mapgrid" width="48" height="48" patternUnits="userSpaceOnUse">
          <path
            d="M 48 0 L 0 0 0 48"
            fill="none"
            stroke="rgba(255,255,255,0.022)"
            strokeWidth="0.5"
          />
        </pattern>
        <filter id="route-glow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect width="800" height="500" fill="url(#mapgrid)" />

      {/* Ghost alternate routes */}
      {alternateRoutes.map((route) => (
        <path
          key={route.id}
          d={smoothPath(route.geometry.points.map(project))}
          stroke="rgba(90,130,180,0.15)"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      ))}

      {/* Glow layer */}
      <path
        d={selectedPath}
        stroke="rgba(74,244,244,0.18)"
        strokeWidth="16"
        fill="none"
        strokeLinecap="round"
        filter="url(#route-glow)"
      />

      {/* Main route line — key restarts draw animation on route change */}
      <path
        key={selectedRoute.id}
        d={selectedPath}
        stroke="#4af4f4"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        className="route-line-animated"
      />

      {/* Origin */}
      <circle cx={originPt.x} cy={originPt.y} r="5.5" fill="#4af4f4" />
      <circle cx={originPt.x} cy={originPt.y} r="11" fill="none" stroke="#4af4f4" strokeWidth="1" opacity="0.35" />

      {/* Destination */}
      <circle cx={destPt.x} cy={destPt.y} r="5.5" fill="#ffffff" />
      <circle cx={destPt.x} cy={destPt.y} r="11" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />

      {/* Labels */}
      <text
        x={originPt.x + originXOff}
        y={originPt.y + originYOff}
        fontSize="9"
        fill="#6b7fa3"
        fontWeight="600"
        fontFamily="Inter, system-ui, sans-serif"
        letterSpacing="0.1em"
        textAnchor={originAnchor}
      >
        {originLabel.toUpperCase()}
      </text>
      <text
        x={destPt.x + destXOff}
        y={destPt.y + destYOff}
        fontSize="9"
        fill="#a0b4cc"
        fontWeight="600"
        fontFamily="Inter, system-ui, sans-serif"
        letterSpacing="0.1em"
        textAnchor={destAnchor}
      >
        {destLabel.toUpperCase()}
      </text>
    </svg>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export function App() {
  const [form, setForm] = useState(defaultRequest);
  const [result, setResult] = useState<PlanTripResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const allRoutes: PlannedRoute[] = result
    ? [result.selectedRoute, ...result.alternateRoutes]
    : [];
  const activeRoute = allRoutes[selectedIdx] ?? null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSelectedIdx(0);

    try {
      const response = await fetch(`${apiBaseUrl}/api/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!response.ok) throw new Error("Route planning failed.");

      const data = (await response.json()) as PlanTripResponse;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="wordmark">WAYPOINT</span>
        </div>

        <form className="trip-form" onSubmit={handleSubmit}>
          <div className="form-section">
            <label className="field-label">
              From
              <input
                className="field-input"
                value={form.origin}
                placeholder="Origin"
                onChange={(e) => setForm({ ...form, origin: e.target.value })}
                required
              />
            </label>
            <label className="field-label">
              To
              <input
                className="field-input"
                value={form.destination}
                placeholder="Destination"
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="form-divider" />

          <div className="form-section">
            <p className="section-title">Vehicle</p>
            <label className="field-label">
              Name
              <input
                className="field-input"
                list="vehicle-suggestions"
                value={form.vehicleProfile.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vehicleProfile: { ...form.vehicleProfile, name: e.target.value },
                  })
                }
                required
              />
              <datalist id="vehicle-suggestions">
                {seedVehicleProfiles.map((v) => (
                  <option key={v.name} value={v.name} />
                ))}
              </datalist>
            </label>
            <div className="field-row">
              <label className="field-label">
                Type
                <select
                  className="field-input"
                  value={form.vehicleProfile.powertrain}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      vehicleProfile: {
                        ...form.vehicleProfile,
                        powertrain: e.target.value as VehiclePowertrain,
                      },
                    })
                  }
                >
                  {powertrains.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt === "hybrid" ? "Hybrid" : "Gas / Diesel"}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                MPG
                <input
                  className="field-input"
                  type="number"
                  min="1"
                  step="0.1"
                  value={form.vehicleProfile.mpgCombined}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      vehicleProfile: {
                        ...form.vehicleProfile,
                        mpgCombined: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
            </div>
            <div className="field-row">
              <label className="field-label">
                Tank (gal)
                <input
                  className="field-input"
                  type="number"
                  min="1"
                  step="0.1"
                  value={form.vehicleProfile.tankCapacityGallons}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      vehicleProfile: {
                        ...form.vehicleProfile,
                        tankCapacityGallons: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
              <label className="field-label">
                Fuel $/gal
                <input
                  className="field-input"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.preferences.fuelPricePerGallon}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      preferences: {
                        ...form.preferences,
                        fuelPricePerGallon: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
            </div>
          </div>

          <div className="form-divider" />

          <div className="form-section">
            <p className="section-title">Priority</p>
            <div className="priority-grid">
              {preferenceOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`priority-btn${form.preferences.priority === opt.value ? " priority-btn--active" : ""}`}
                  onClick={() =>
                    setForm({
                      ...form,
                      preferences: { ...form.preferences, priority: opt.value },
                    })
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="plan-btn" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" />
                Planning…
              </>
            ) : (
              "Plan Trip"
            )}
          </button>

          {error && <p className="error-msg">{error}</p>}
        </form>
      </aside>

      {/* ── Canvas ── */}
      <main className="canvas">
        {loading && (
          <div className="canvas-state">
            <div className="loading-ring" />
            <p className="state-label">Calculating routes…</p>
          </div>
        )}

        {!loading && error && (
          <div className="canvas-state">
            <p className="state-icon">⚠</p>
            <p className="state-label">{error}</p>
          </div>
        )}

        {!loading && !error && !result && (
          <div className="canvas-state">
            <p className="canvas-empty-icon">↗</p>
            <p className="state-label">Enter your trip to preview the route</p>
          </div>
        )}

        {!loading && result && activeRoute && (
          <>
            <div className="map-area">
              <RouteMap
                selectedRoute={activeRoute}
                alternateRoutes={allRoutes.filter((_, i) => i !== selectedIdx)}
                originLabel={result.trip.origin}
                destLabel={result.trip.destination}
              />
            </div>

            <div className="route-panel">
              <div className="primary-route">
                <div className="primary-route__header">
                  <div>
                    <p className="primary-route__tag">Recommended</p>
                    <h2 className="primary-route__name">{activeRoute.label}</h2>
                  </div>
                  <div className="primary-route__eta">
                    <span className="eta-value">{formatEta(activeRoute.etaMinutes)}</span>
                    <span className="eta-dist">{activeRoute.distanceMiles} mi</span>
                  </div>
                </div>

                <div className="trip-metrics">
                  <div className="metric">
                    <span className="metric__label">Fuel used</span>
                    <span className="metric__value">{activeRoute.fuelUsedGallons} gal</span>
                    <span className="metric__sub">{money(activeRoute.estimatedFuelCost)}</span>
                  </div>
                  <div className="metric">
                    <span className="metric__label">Tolls</span>
                    <span className="metric__value">
                      {activeRoute.tollCost > 0 ? money(activeRoute.tollCost) : "None"}
                    </span>
                  </div>
                  <div className="metric metric--total">
                    <span className="metric__label">Trip cost</span>
                    <span className="metric__value">{money(activeRoute.totalTripCost)}</span>
                  </div>
                </div>
              </div>

              {allRoutes.length > 1 && (
                <div>
                  <p className="alternates__label">Alternate routes</p>
                  <div className="alternates__list">
                    {allRoutes.map((route, idx) => (
                      <button
                        key={route.id}
                        type="button"
                        className={`alt-btn${idx === selectedIdx ? " alt-btn--active" : ""}`}
                        onClick={() => setSelectedIdx(idx)}
                      >
                        <span className="alt-btn__name">{route.label}</span>
                        <span className="alt-btn__eta">{formatEta(route.etaMinutes)}</span>
                        <span className="alt-btn__cost">{money(route.totalTripCost)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
