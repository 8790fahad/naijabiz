import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import api from "../api/client";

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
  }, [stateCode]);

  async function discoverState() {
    try {
      await api.post("/api/collection-jobs/state", { stateCode, sourceSlug: "osm-overpass", categorySlugs: selectedCats });
      toast.success("State discovery queued (Overpass)");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed");
    }
  }

  const st = states.find((s) => s.code === stateCode);
  const center: [number, number] = st ? [Number(st.minLat) + 0.4, Number(st.minLng) + 0.4] : [9.08, 8.68];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Location discovery</h1>
          <p className="text-sm text-slate-500">Map uses OpenStreetMap tiles. Collection uses the Overpass API for the selected state.</p>
        </div>
        <select className="rounded-lg border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
          {states.map((s) => (
            <option key={s.code} value={s.code}>{s.name}</option>
          ))}
        </select>
        <select multiple className="h-24 w-48 rounded-lg border px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" value={selectedCats} onChange={(e) => setSelectedCats(Array.from(e.target.selectedOptions, (o) => o.value))}>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <button onClick={discoverState} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white">Discover this state</button>
      </div>
      {st && (
        <p className="text-xs text-slate-500">{st.LocalGovernmentAreas?.length || 0} LGAs in seed data for {st.name}.</p>
      )}
      <div className="h-[520px] overflow-hidden rounded-xl border dark:border-slate-800">
        <MapContainer center={center} zoom={8} style={{ height: "100%", width: "100%" }}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {points.map((p) => (
            <CircleMarker key={p.id} center={[p.latitude, p.longitude]} radius={5} pathOptions={{ color: "#059669" }}>
              <Popup>{p.name}</Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
