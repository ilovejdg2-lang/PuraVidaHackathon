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
  lockFrame = false,
  interactive = true,
  height = { xs: 360, lg: 551 },
  ariaLabel = "Mapa de emergencias",
}: {
  items: CampaignSummary[];
  selectedId?: string | null;
  /** ISO country for map frame; empty = whole LatAm. */
  focusCountry?: string | null;
  onSelect?: (id: string) => void;
  /** Keep the country or LatAm frame even when markers exist. */
  lockFrame?: boolean;
  /** Landing preview leaves wheel and touch scroll to the page. */
  interactive?: boolean;
  height?: number | { xs?: number; lg?: number };
  ariaLabel?: string;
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
        scrollWheelZoom: interactive,
        dragging: interactive,
        touchZoom: interactive,
        doubleClickZoom: interactive,
        boxZoom: interactive,
        keyboard: interactive,
        zoomControl: interactive,
      });
      if (!interactive) container.style.touchAction = "pan-y";
      const frameFit = {
        padding: lockFrame ? ([16, 16] as [number, number]) : ([28, 28] as [number, number]),
        maxZoom: lockFrame ? 9 : 8,
      };
      map.fitBounds(frame, frameFit);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      const pinIcon = (selected: boolean) =>
        L.icon({
          iconUrl: "/brand/map-pin.svg",
          iconSize: selected ? [28, 36] : [23, 30],
          iconAnchor: selected ? [14, 36] : [11.5, 30],
          popupAnchor: [0, -28],
        });

      const markerBounds: [number, number][] = [];
      for (const item of withCoords) {
        const marker = L.marker([item.latitude!, item.longitude!], {
          icon: pinIcon(selectedId === item.id),
          title: item.name,
          keyboard: Boolean(onSelect),
        }).addTo(map);
        if (onSelect) {
          marker.bindPopup(
            `<strong>${escapeHtml(item.name)}</strong><br/>${escapeHtml(item.location)}<br/>${escapeHtml(item.raisedConfirmed)} / ${escapeHtml(item.goalAmount)} USDC`,
          );
          marker.on("click", () => onSelect(item.id));
          if (selectedId === item.id) marker.openPopup();
        }
        markerBounds.push([item.latitude!, item.longitude!]);
      }

      // Markers win over an empty country frame unless the caller locks the frame.
      if (!lockFrame && markerBounds.length > 1) {
        map.fitBounds(markerBounds, { padding: [24, 24], maxZoom: 12 });
      } else if (!lockFrame && markerBounds.length === 1) {
        map.setView(markerBounds[0], 11);
      } else {
        map.fitBounds(frame, frameFit);
      }

      mapRef.current = map;
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [items, mapId, onSelect, selectedId, focusCountry, interactive, lockFrame]);

  return (
    <Box
      id={`emergencies-${mapId}`}
      sx={{
        height,
        width: "100%",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 0,
        touchAction: interactive ? undefined : "pan-y",
        bgcolor: "#CED9D5",
        "& .leaflet-bar": {
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 0,
          boxShadow: "none",
        },
        "& .leaflet-bar a": {
          width: 32,
          height: 32,
          lineHeight: "32px",
          borderRadius: 0,
          color: "text.primary",
          transition: "background-color 240ms ease, color 240ms ease",
          "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          "&:hover": { bgcolor: "primary.main", color: "primary.contrastText" },
        },
        "& .leaflet-popup-content-wrapper, & .leaflet-popup-tip": {
          borderRadius: 0,
          boxShadow: "none",
        },
        "& .leaflet-popup-content-wrapper": {
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
        },
      }}
      role="region"
      aria-label={ariaLabel}
    />
  );
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
