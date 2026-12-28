import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import { Map as MapIcon, Play, X } from "lucide-react";
import api from "../api/client";
import { PageHeader, Spinner, cn } from "../components/ui";

type State = {
  id: number;
  code: string;
  name: string;
  minLat: string;
  minLng: string;
  LocalGovernmentAreas: Array<{ id: number; name: string }>;
};

type Category = { slug: string; name: string };

export default function Discovery() {
  const [states, setStates] = useState<State[]>([]);
  const [stateCode, setStateCode] = useState("LA");
  const [points, setPoints] = useState<Array<{ id: string; name: string; latitude: number; longitude: number }>>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    api.get("/api/locations/states").then((r) => setStates(r.data));
    api.get("/api/categories").then((r) => setCategories(r.data));
  }, []);

  async function loadMap() {
    const { data } = await api.get("/api/businesses", { params: { stateCode, pageSize: 100 } });
    setPoints(
      data.rows
        .filter((r: { latitude?: number }) => r.latitude != null)
        .map((r: { id: string; name: string; latitude: number; longitude: number }) => ({
          id: r.id,
          name: r.name,
          latitude: Number(r.latitude),
          longitude: Number(r.longitude),
        }))
    );
  }

  useEffect(() => {
    loadMap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateCode]);

  async function discoverState() {
    setRunning(true);
    try {
      await api.post("/api/collection-jobs/state", { stateCode, sourceSlug: "osm-overpass", categorySlugs: selectedCats });
      toast.success("State discovery queued (Overpass)");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed");
    } finally {
      setRunning(false);
    }
  }

  const st = states.find((s) => s.code === stateCode);
  const center: [number, number] = st ? [Number(st.minLat) + 0.4, Number(st.minLng) + 0.4] : [9.08, 8.68];

  return (
    <div className="space-y-5">
      <PageHeader
        icon={MapIcon}
        title="Location discovery"
        subtitle="Map uses OpenStreetMap tiles. Collection uses the Overpass API for the selected state."
      />

      <div className="card-pad space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">State</label>
            <select className="input" value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-1 lg:col-span-2">
            <label className="label">
              Categories (optional){" "}
              {selectedCats.length > 0 && <span className="text-emerald-600 dark:text-emerald-400">· {selectedCats.length} selected</span>}
            </label>
            <div className="scroll-thin flex max-h-24 flex-wrap gap-1.5 overflow-auto rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              {categories.map((c) => {
                const on = selectedCats.includes(c.slug);
                return (
                  <button
                    type="button"
                    key={c.slug}
                    onClick={() =>
                      setSelectedCats((prev) => (prev.includes(c.slug) ? prev.filter((s) => s !== c.slug) : [...prev, c.slug]))
                    }
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs transition",
                      on
                        ? "border-emerald-500 bg-emerald-50 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300"
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-end">
            <button onClick={discoverState} disabled={running} className="btn-primary w-full">
              {running ? <Spinner /> : <Play size={14} />}
              {running ? "Queuing…" : "Discover this state"}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          {st && (
            <span>
              {st.LocalGovernmentAreas?.length || 0} LGAs in seed data for {st.name}
            </span>
          )}
          <span>{points.length} mapped businesses shown</span>
        </div>
      </div>

      <div className="card h-[540px] overflow-hidden p-1.5">
        <MapContainer center={center} zoom={8} style={{ height: "100%", width: "100%" }} key={stateCode}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {points.map((p) => (
            <CircleMarker key={p.id} center={[p.latitude, p.longitude]} radius={5} pathOptions={{ color: "#059669", fillColor: "#10b981", fillOpacity: 0.85, weight: 1.5 }}>
              <Popup>{p.name}</Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
