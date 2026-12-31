"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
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

const VECTOR_MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function buildPopupHtml(p: MapComplaintPoint, markerColor: string): string {
  const safeTitle = escapeHtml(p.title);
  const safeLoc = escapeHtml(p.locationText);
  const safeCat = escapeHtml(p.category);
  const safeStatus = escapeHtml(p.status);
  const photoHtml =
    p.photoUrl && p.photoUrl.startsWith("/api/complaints/photo/")
      ? '<img src="' +
        escapeHtml(p.photoUrl) +
        '" alt="Foto laporan" loading="lazy" style="width:100%;height:112px;object-fit:cover;display:block;" />'
      : "";

  return (
    '<div style="font-family:inherit;overflow:hidden;">' +
    photoHtml +
    '<div style="padding:12px;">' +
    '<div style="display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-bottom:6px;">' +
    '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:' +
    markerColor +
    '1a;color:' +
    markerColor +
    ';">' +
    safeStatus +
    "</span></div>" +
    '<p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#0f172a;line-height:1.3;">' +
    safeTitle +
    "</p>" +
    '<p style="margin:0 0 6px;font-size:11px;color:#475569;line-height:1.35;">' +
    safeCat +
    " • " +
    safeLoc +
    "</p>" +
    '<a href="/lacak/' +
    encodeURIComponent(p.ticketCode) +
    '" style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#047857;text-decoration:none;">Lihat Detail &amp; Progres →</a>' +
    "</div></div>"
  );
}

interface MarkerRecord {
  marker: maplibregl.Marker;
  dot: HTMLDivElement;
  popup: maplibregl.Popup;
  lng: number;
  lat: number;
  color: string;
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
  const mapRef = useRef<maplibregl.Map | null>(null);
  const recordsRef = useRef<Map<number, MarkerRecord>>(new Map());
  const onSelectRef = useRef(onSelectPoint);
  onSelectRef.current = onSelectPoint;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: VECTOR_MAP_STYLE,
      center: [DEFAULT_MAP_CENTER[1], DEFAULT_MAP_CENTER[0]], // [lng, lat]
      zoom: DEFAULT_MAP_ZOOM,
      maxZoom: 19,
      attributionControl: { compact: true },
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-left"
    );

    const resizeTimer = window.setTimeout(() => {
      map.resize();
    }, 150);

    mapRef.current = map;

    return () => {
      window.clearTimeout(resizeTimer);
      for (const rec of recordsRef.current.values()) {
        rec.marker.remove();
      }
      recordsRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const rec of recordsRef.current.values()) {
      rec.marker.remove();
    }
    recordsRef.current.clear();

    const valid = points.filter(
      (p) => typeof p.latitude === "number" && typeof p.longitude === "number"
    );

    const bounds = new maplibregl.LngLatBounds();

    for (const p of valid) {
      const lat = p.latitude as number;
      const lng = p.longitude as number;
      bounds.extend([lng, lat]);

      const st = STATUS_STYLES[p.status] || { marker: "#059669" };

      // Outer wrapper owned by MapLibre translate transform; inner dot handles size/ring safely
      const el = document.createElement("div");
      el.style.cursor = "pointer";
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", p.title);

      const dot = document.createElement("div");
      dot.style.width = "18px";
      dot.style.height = "18px";
      dot.style.borderRadius = "999px";
      dot.style.backgroundColor = st.marker;
      dot.style.border = "2.5px solid #ffffff";
      dot.style.boxShadow = "0 2px 8px rgba(15, 23, 42, 0.28)";
      dot.style.transition = "all 0.2s ease";
      el.appendChild(dot);

      const popup = new maplibregl.Popup({
        offset: 16,
        maxWidth: "260px",
        closeButton: true,
        closeOnClick: false,
      }).setHTML(buildPopupHtml(p, st.marker));

      const marker = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(map);

      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        for (const [id, rec] of recordsRef.current.entries()) {
          if (id !== p.id && rec.popup.isOpen()) {
            rec.popup.remove();
          }
        }
        onSelectRef.current(p);
      });

      recordsRef.current.set(p.id, {
        marker,
        dot,
        popup,
        lng,
        lat,
        color: st.marker,
      });
    }

    if (valid.length === 1) {
      map.flyTo({
        center: [valid[0].longitude as number, valid[0].latitude as number],
        zoom: 15,
        duration: 500,
      });
    } else if (valid.length > 1) {
      map.fitBounds(bounds, {
        padding: 48,
        maxZoom: 15,
        duration: 500,
      });
    }
  }, [points]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const [id, rec] of recordsRef.current.entries()) {
      const isSelected = selectedId === id;
      rec.dot.style.width = isSelected ? "24px" : "18px";
      rec.dot.style.height = isSelected ? "24px" : "18px";
      rec.dot.style.border = isSelected ? "3.5px solid #ffffff" : "2.5px solid #ffffff";
      rec.dot.style.boxShadow = isSelected
        ? "0 0 0 4px rgba(4, 120, 87, 0.25), 0 4px 12px rgba(15, 23, 42, 0.35)"
        : "0 2px 8px rgba(15, 23, 42, 0.28)";

      if (isSelected) {
        map.flyTo({
          center: [rec.lng, rec.lat],
          zoom: Math.max(map.getZoom(), 15),
          duration: 600,
        });
        if (!rec.popup.isOpen()) {
          rec.marker.togglePopup();
        }
      } else if (rec.popup.isOpen()) {
        rec.popup.remove();
      }
    }
  }, [selectedId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[420px] lg:h-[580px] rounded-2xl border border-[#dbe7e1] overflow-hidden bg-emerald-50/40 relative"
    />
  );
}
