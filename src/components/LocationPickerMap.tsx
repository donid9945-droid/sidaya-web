"use client";

import { useEffect, useRef } from "react";
import type LType from "leaflet";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "@/lib/constants";

interface LocationPickerMapProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number, lng: number) => void;
}

export function LocationPickerMap({
  latitude,
  longitude,
  onChange,
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const markerRef = useRef<LType.CircleMarker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let mounted = true;
    let leafletModule: typeof LType | null = null;

    async function init() {
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current || mapRef.current) return;
      leafletModule = L;

      const startLat = latitude ?? DEFAULT_MAP_CENTER[0];
      const startLng = longitude ?? DEFAULT_MAP_CENTER[1];

      const map = L.map(containerRef.current, {
        center: [startLat, startLng],
        zoom: DEFAULT_MAP_ZOOM,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);

      if (latitude !== null && longitude !== null) {
        markerRef.current = L.circleMarker([latitude, longitude], {
          radius: 10,
          fillColor: "#009e66",
          color: "#ffffff",
          weight: 3,
          opacity: 1,
          fillOpacity: 0.95,
        }).addTo(map);
      }

      map.on("click", (ev: LType.LeafletMouseEvent) => {
        const lat = Number(ev.latlng.lat.toFixed(6));
        const lng = Number(ev.latlng.lng.toFixed(6));
        if (!leafletModule) return;
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = leafletModule
            .circleMarker([lat, lng], {
              radius: 10,
              fillColor: "#009e66",
              color: "#ffffff",
              weight: 3,
              opacity: 1,
              fillOpacity: 0.95,
            })
            .addTo(map);
        }
        onChangeRef.current(lat, lng);
      });

      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 150);
    }

    init();

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    async function syncMarker() {
      if (!mapRef.current || latitude === null || longitude === null) return;
      const L = (await import("leaflet")).default;
      const map = mapRef.current;
      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
      } else {
        markerRef.current = L.circleMarker([latitude, longitude], {
          radius: 10,
          fillColor: "#009e66",
          color: "#ffffff",
          weight: 3,
          opacity: 1,
          fillOpacity: 0.95,
        }).addTo(map);
      }
      map.flyTo([latitude, longitude], Math.max(map.getZoom(), 15), {
        duration: 0.6,
      });
    }
    syncMarker();
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[260px] sm:h-[300px] rounded-2xl border border-[#dbe7e1] overflow-hidden bg-emerald-50/40"
    />
  );
}
