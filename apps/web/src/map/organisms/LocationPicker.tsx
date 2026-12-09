"use client";

import { useEffect, useId, useRef } from "react";
import { Box, Typography } from "@mui/material";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { loadLeaflet } from "../loadLeaflet";

const CR_CENTER = { lat: 9.7489, lng: -83.7534 };

export function LocationPicker({
  latitude,
  longitude,
  onChange,
  error,
}: {
  latitude: number | null;
  longitude: number | null;
  onChange: (coords: { latitude: number; longitude: number }) => void;
  error?: string;
}) {
  const mapId = useId().replace(/:/g, "");
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const L = await loadLeaflet();
      if (cancelled) return;
      const container = document.getElementById(`picker-${mapId}`);
      if (!container || mapRef.current) return;

      // Leaflet 1.9.4 can run the zoom timer after the map is removed.
      const map = L.map(container, { zoomAnimation: false }).setView(
        [
          latitude ?? CR_CENTER.lat,
          longitude ?? CR_CENTER.lng,
        ],
        latitude != null ? 11 : 7,
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 18,
      }).addTo(map);

      const icon = L.icon({
        iconUrl: "/brand/map-pin.svg",
        iconSize: [23, 30],
        iconAnchor: [11.5, 30],
      });

      if (latitude != null && longitude != null) {
        markerRef.current = L.marker([latitude, longitude], { icon }).addTo(map);
      }

      map.on("click", (event) => {
        const { lat, lng } = map.wrapLatLng(event.latlng);
        if (lat < -90 || lat > 90) return;
        if (markerRef.current) {
          markerRef.current.setLatLng(event.latlng);
        } else {
          markerRef.current = L.marker(event.latlng, { icon }).addTo(map);
        }
        onChange({
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        });
      });

      mapRef.current = map;
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Mount once; updates go through marker setLatLng on click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId]);

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Confirmá el punto en el mapa (hacé clic). Sin coordenadas no se puede
        guardar la campaña.
      </Typography>
      <Box
        id={`picker-${mapId}`}
        sx={{
          height: 280,
          width: "100%",
          minWidth: 0,
          position: "relative",
          overflow: "hidden",
          isolation: "isolate",
          border: "1px solid",
          borderColor: error ? "error.main" : "divider",
          borderRadius: 1,
        }}
      />
      {error ? (
        <Typography variant="caption" color="error" role="alert">{error}</Typography>
      ) : latitude != null && longitude != null ? (
        <Typography variant="caption" color="text.secondary">
          Seleccionado: {latitude}, {longitude}
        </Typography>
      ) : (
        <Typography variant="caption" color="text.secondary">
          Todavía no hay punto seleccionado.
        </Typography>
      )}
    </Box>
  );
}
