import { useEffect, useRef } from "react";
import L from "leaflet";
import type { MapStop } from "@/types/travel";

interface InteractiveMapProps {
  center: [number, number];
  stops: MapStop[];
  selectedDay: number | null;
  onSelectStop?: (stop: MapStop) => void;
}

const KIND_COLOR: Record<MapStop["kind"], string> = {
  airport: "#0ea5e9",
  hotel: "#8b5cf6",
  sight: "#4f46e5",
};

export function InteractiveMap({
  center,
  stops,
  selectedDay,
  onSelectStop,
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const visibleStops =
      selectedDay === null
        ? stops
        : stops.filter((s) => s.kind !== "sight" || s.day === selectedDay);

    const latLngs: L.LatLngExpression[] = [];

    visibleStops.forEach((stop) => {
      const pos: L.LatLngExpression = [stop.lat, stop.lng];
      latLngs.push(pos);

      const badgeText =
        stop.kind === "airport"
          ? "✈"
          : stop.kind === "hotel"
            ? "H"
            : String(stop.day ?? "•");

      const icon = L.divIcon({
        className: "agentvoyage-map-pin",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${KIND_COLOR[stop.kind]};color:#ffffff;font-weight:700;font-size:12px;border:2.5px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.28);">${badgeText}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker(pos, { icon }).addTo(group);
      marker.bindPopup(
        `<div style="min-width:170px">
          <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:2px">${stop.label}</div>
          <div style="font-size:12px;color:#475569">${stop.note}</div>
        </div>`
      );
      marker.on("click", () => onSelectStop?.(stop));
    });

    if (latLngs.length >= 2) {
      L.polyline(latLngs, {
        color: "#6366f1",
        weight: 3,
        opacity: 0.75,
        dashArray: "6 6",
      }).addTo(group);
      map.fitBounds(L.latLngBounds(latLngs), { padding: [36, 36], maxZoom: 13 });
    } else {
      map.setView(center, 12);
    }
  }, [center, onSelectStop, selectedDay, stops]);

  return (
    <div
      ref={containerRef}
      className="h-[340px] w-full rounded-xl border border-slate-200 bg-slate-100 sm:h-[380px]"
      aria-label="Interactive destination itinerary map"
    />
  );
}
