"use client";

import { useEffect, useRef } from "react";
import type LType from "leaflet";
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  STATUS_STYLES,
  formatCategoryLabel,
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

function buildPopupHtml(p: MapComplaintPoint, markerColor: string): string {
  const safeTitle = escapeHtml(p.title);
  const safeLoc = escapeHtml(p.locationText);
  const safeCat = escapeHtml(formatCategoryLabel(p.category));
  const safeStatus = escapeHtml(p.status);
  const photoHtml =
    p.photoUrl && p.photoUrl.startsWith("/api/complaints/photo/")
      ? '<img src="' +
        escapeHtml(p.photoUrl) +
        '" alt="Foto laporan" loading="lazy" style="width:100%;height:110px;object-fit:cover;display:block;" />'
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
    '<p style="margin:0 0 6px;font-size:11px;color:#475569;">' +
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

function buildPinIconHtml(color: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" style="display:block;filter:drop-shadow(0 3px 6px rgba(15,23,42,0.35));">' +
    '<path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17c0 10.6 13.1 24.1 14.7 25.7a1.15 1.15 0 0 0 1.6 0C19.4 41.1 32.5 27.6 32.5 17 32.5 8.44 25.56 1.5 17 1.5Z" fill="' +
    color +
    '" stroke="#ffffff" stroke-width="2"/>' +
    '<circle cx="17" cy="16.5" r="6.2" fill="#ffffff"/>' +
    "</svg>"
  );
}

interface MarkerRecord {
  point: MapComplaintPoint;
  color: string;
  popupHtml: string;
  isPin: boolean;
  marker: LType.CircleMarker | LType.Marker;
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
  const leafletRef = useRef<typeof LType | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerRef = useRef<LType.LayerGroup | null>(null);
  const recordsRef = useRef<Map<number, MarkerRecord>>(new Map());
  const activeIdRef = useRef<number | null>(null);
  const selectedIdRef = useRef<number | null>(selectedId);
  const onSelectRef = useRef(onSelectPoint);

  selectedIdRef.current = selectedId;
  onSelectRef.current = onSelectPoint;

  const createMarker = (
    L: typeof LType,
    p: MapComplaintPoint,
    color: string,
    popupHtml: string,
    asPin: boolean
  ): LType.CircleMarker | LType.Marker => {
    const lat = p.latitude as number;
    const lng = p.longitude as number;

    const marker: LType.CircleMarker | LType.Marker = asPin
      ? L.marker([lat, lng], {
          icon: L.divIcon({
            html: buildPinIconHtml(color),
            className: "sidaya-pin-marker",
            iconSize: [34, 44],
            iconAnchor: [17, 43],
            popupAnchor: [0, -40],
          }),
          zIndexOffset: 1000,
        })
      : L.circleMarker([lat, lng], {
          radius: 9,
          fillColor: color,
          color: "#ffffff",
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.94,
        });

    marker.bindPopup(popupHtml);
    marker.on("click", () => {
      onSelectRef.current(p);
    });
    return marker;
  };

  useEffect(() => {
    let mounted = true;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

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
        recordsRef.current.clear();
        activeIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function renderPoints() {
      const L = leafletRef.current || (await import("leaflet")).default;
      if (cancelled || !mapRef.current || !layerRef.current) return;
      leafletRef.current = L;

      const layer = layerRef.current;
      layer.clearLayers();
      recordsRef.current.clear();
      activeIdRef.current = null;

      const valid = points.filter(
        (p) => typeof p.latitude === "number" && typeof p.longitude === "number"
      );

      const bounds: [number, number][] = [];
      const currentSelectedId = selectedIdRef.current;

      for (const p of valid) {
        const lat = p.latitude as number;
        const lng = p.longitude as number;
        bounds.push([lat, lng]);

        const st = STATUS_STYLES[p.status] || { marker: "#059669" };
        const popupHtml = buildPopupHtml(p, st.marker);
        const isPin = currentSelectedId === p.id;
        const marker = createMarker(L, p, st.marker, popupHtml, isPin);

        marker.addTo(layer);
        recordsRef.current.set(p.id, {
          point: p,
          color: st.marker,
          popupHtml,
          isPin,
          marker,
        });

        if (isPin) {
          activeIdRef.current = p.id;
        }
      }

      if (bounds.length > 0 && currentSelectedId === null) {
        mapRef.current.fitBounds(bounds, { padding: [44, 44], maxZoom: 15 });
      } else if (activeIdRef.current !== null) {
        const activeRec = recordsRef.current.get(activeIdRef.current);
        if (activeRec) {
          activeRec.marker.openPopup();
        }
      }
    }

    renderPoints();
    return () => {
      cancelled = true;
    };
  }, [points]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;

    const prevId = activeIdRef.current;

    // Kembalikan penanda sebelumnya ke bentuk bulat
    if (prevId !== null && prevId !== selectedId) {
      const prevRec = recordsRef.current.get(prevId);
      if (prevRec && prevRec.isPin) {
        layer.removeLayer(prevRec.marker);
        const circle = createMarker(
          L,
          prevRec.point,
          prevRec.color,
          prevRec.popupHtml,
          false
        );
        circle.addTo(layer);
        prevRec.marker = circle;
        prevRec.isPin = false;
      }
    }

    if (selectedId === null) {
      activeIdRef.current = null;
      return;
    }

    const nextRec = recordsRef.current.get(selectedId);
    if (!nextRec) return;

    // Ubah penanda yang baru dipilih menjadi ikon pin di paling depan
    if (!nextRec.isPin) {
      layer.removeLayer(nextRec.marker);
      const pin = createMarker(
        L,
        nextRec.point,
        nextRec.color,
        nextRec.popupHtml,
        true
      );
      pin.addTo(layer);
      nextRec.marker = pin;
      nextRec.isPin = true;
    }

    activeIdRef.current = selectedId;

    const lat = nextRec.point.latitude as number;
    const lng = nextRec.point.longitude as number;
    map.flyTo([lat, lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
    nextRec.marker.openPopup();
  }, [selectedId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[420px] lg:h-[580px] rounded-2xl border border-[#dbe7e1] overflow-hidden bg-emerald-50/40"
    />
  );
}
