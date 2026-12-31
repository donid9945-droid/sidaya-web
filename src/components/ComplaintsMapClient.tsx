"use client";

import { useEffect, useRef } from "react";
import type LType from "leaflet";
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  STATUS_STYLES,
} from "@/lib/constants";

export interface MapComplaintPoint {
  id: number;
  ticketCode: string;
  category: string;
  title: string;
  locationText: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  reporterName: string;
  isAnonymous: boolean;
  hasPhoto?: boolean;
  photoUrl: string | null;
  createdAt: string;
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function ComplaintsMapClient({
  points,
  selectedId,
  onSelectPoint,
}: {
  points: MapComplaintPoint[];
  selectedId: number | null;
  onSelectPoint: (point: MapComplaintPoint) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerRef = useRef<LType.LayerGroup | null>(null);
  const markerByIdRef = useRef<Map<number, LType.CircleMarker>>(new Map());
  const onSelectRef = useRef(onSelectPoint);
  onSelectRef.current = onSelectPoint;

  useEffect(() => {
    let mounted = true;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: DEFAULT_MAP_CENTER,
        zoom: DEFAULT_MAP_ZOOM,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 150);
    }

    initMap();
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function renderPoints() {
      if (!mapRef.current || !layerRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !mapRef.current || !layerRef.current) return;

      const layer = layerRef.current;
      layer.clearLayers();
      markerByIdRef.current.clear();

      const valid = points.filter(
        (p) => typeof p.latitude === "number" && typeof p.longitude === "number"
      );

      const bounds: [number, number][] = [];

      for (const p of valid) {
        const lat = p.latitude as number;
        const lng = p.longitude as number;
        bounds.push([lat, lng]);

        const st = STATUS_STYLES[p.status] || { marker: "#059669" };
        const isSelected = selectedId === p.id;

        const marker = L.circleMarker([lat, lng], {
          radius: isSelected ? 12 : 9,
          fillColor: st.marker,
          color: "#ffffff",
          weight: isSelected ? 3.5 : 2.5,
          opacity: 1,
          fillOpacity: 0.94,
        });

        const safeTicket = escapeHtml(p.ticketCode);
        const safeTitle = escapeHtml(p.title);
        const safeLoc = escapeHtml(p.locationText);
        const safeCat = escapeHtml(p.category);
        const safeStatus = escapeHtml(p.status);
        const photoHtml =
          p.photoUrl && p.photoUrl.startsWith("/api/complaints/photo/")
            ? '<img src="' +
              escapeHtml(p.photoUrl) +
              '" alt="Foto laporan" loading="lazy" style="width:100%;height:110px;object-fit:cover;display:block;" />'
            : "";

        const popupHtml =
          '<div style="font-family:inherit;overflow:hidden;">' +
          photoHtml +
          '<div style="padding:12px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">' +
          '<span style="font-size:11px;font-weight:700;color:#047857;">' +
          safeTicket +
          "</span>" +
          '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:' +
          st.marker +
          '1a;color:' +
          st.marker +
          ';">' +
          safeStatus +
          "</span></div>" +
          '<p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#0f172a;line-height:1.3;">' +
          safeTitle +
          "</p>" +
          '<p style="margin:0 0 6px;font-size:11px;color:#475569;">' +
          safeCat +
          " • " +
          safeLoc +
          "</p>" +
          '<a href="/lacak/' +
          encodeURIComponent(p.ticketCode) +
          '" style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#047857;text-decoration:none;">Lihat Detail &amp; Progres →</a>' +
          "</div></div>";

        marker.bindPopup(popupHtml);
        marker.on("click", () => {
          onSelectRef.current(p);
        });
        marker.addTo(layer);
        markerByIdRef.current.set(p.id, marker);
      }

      if (bounds.length > 0 && selectedId === null) {
        mapRef.current.fitBounds(bounds, { padding: [44, 44], maxZoom: 15 });
      }
    }

    renderPoints();
    return () => {
      cancelled = true;
    };
  }, [points, selectedId]);

  useEffect(() => {
    if (!mapRef.current || selectedId === null) return;
    const marker = markerByIdRef.current.get(selectedId);
    if (marker) {
      mapRef.current.flyTo(marker.getLatLng(), Math.max(mapRef.current.getZoom(), 15), {
        duration: 0.6,
      });
      marker.openPopup();
    }
  }, [selectedId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[420px] lg:h-[580px] rounded-2xl border border-[#dbe7e1] overflow-hidden bg-emerald-50/40"
    />
  );
}
