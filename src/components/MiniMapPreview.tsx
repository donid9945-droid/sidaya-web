"use client";

import { useEffect, useRef } from "react";
import type LType from "leaflet";
import { STATUS_STYLES } from "@/lib/constants";

export function MiniMapPreview({
  latitude,
  longitude,
  status,
}: {
  latitude: number;
  longitude: number;
  status: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);

  useEffect(() => {
    let mounted = true;

    async function init() {
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: [latitude, longitude],
        zoom: 15,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);

      const st = STATUS_STYLES[status] || { marker: "#059669" };
      L.circleMarker([latitude, longitude], {
        radius: 10,
        fillColor: st.marker,
        color: "#ffffff",
        weight: 3,
        opacity: 1,
        fillOpacity: 0.95,
      }).addTo(map);

      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 150);
    }

    init();
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [latitude, longitude, status]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[220px] rounded-2xl border border-[#dbe7e1] overflow-hidden bg-emerald-50/40"
    />
  );
}
