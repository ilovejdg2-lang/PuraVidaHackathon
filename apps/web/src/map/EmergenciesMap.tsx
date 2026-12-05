"use client";

import { useEffect, useId, useRef } from "react";
import { Box } from "@mui/material";
import {
  LATAM_MAP_BOUNDS,
  latamCountryBounds,
  type CampaignSummary,
} from "@humanitarian-platform/shared";
import type { Map as LeafletMap } from "leaflet";

export function EmergenciesMap({
  items,
  selectedId,
  focusCountry,
  onSelect,
}: {
  items: CampaignSummary[];
  selectedId?: string | null;
  /** ISO country for map frame; empty = whole LatAm. */
  focusCountry?: string | null;
  onSelect: (id: string) => void;
}) {
  const mapId = useId().replace(/:/g, "");
  const mapRef = useRef<LeafletMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (cancelled) return;
      const container = document.getElementById(`emergencies-${mapId}`);
      if (!container) return;
      mapRef.current?.remove();

      const withCoords = items.filter(
        (item) => item.latitude != null && item.longitude != null,
      );
      const countryBounds = focusCountry
        ? latamCountryBounds(focusCountry)
        : null;
      const frame = countryBounds ?? LATAM_MAP_BOUNDS;

      const map = L.map(container, {
        worldCopyJump: true,
        // Leaflet 1.9.4 can run the zoom timer after the map is removed.
        zoomAnimation: false,
      });
      map.fitBounds(frame, { padding: [28, 28], maxZoom: 8 });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 18,
      }).addTo(map);

      const icon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      const markerBounds: [number, number][] = [];
      for (const item of withCoords) {
        const marker = L.marker([item.latitude!, item.longitude!], {
          icon,
          title: item.name,
        }).addTo(map);
        marker.bindPopup(
          `<strong>${item.name}</strong><br/>${item.location}<br/>${item.raisedConfirmed} / ${item.goalAmount} USDC`,
        );
        marker.on("click", () => onSelect(item.id));
        if (selectedId === item.id) marker.openPopup();
        markerBounds.push([item.latitude!, item.longitude!]);
      }

      // Markers win over empty country frame; country wins over LatAm default.
      if (markerBounds.length > 1) {
        map.fitBounds(markerBounds, { padding: [24, 24], maxZoom: 12 });
      } else if (markerBounds.length === 1) {
        map.setView(markerBounds[0], 11);
      } else {
        map.fitBounds(frame, { padding: [28, 28], maxZoom: 8 });
      }

      mapRef.current = map;
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [items, mapId, onSelect, selectedId, focusCountry]);

  return (
    <Box
      id={`emergencies-${mapId}`}
      sx={{
        height: { xs: 320, md: 480 },
        width: "100%",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 1,
      }}
      role="region"
      aria-label="Mapa de emergencias"
    />
  );
}
