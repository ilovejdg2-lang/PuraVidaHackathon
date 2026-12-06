"use client";

import { useEffect, useId, useRef } from "react";
import { Box, Typography } from "@mui/material";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";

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
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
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
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      if (latitude != null && longitude != null) {
        markerRef.current = L.marker([latitude, longitude], { icon }).addTo(map);
      }

      map.on("click", (event) => {
        const { lat, lng } = event.latlng;
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], { icon }).addTo(map);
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
        Confirmá el punto en el mapa (hacé clic). Sin coordenadas no se publica
        en el mapa de emergencias.
      </Typography>
      <Box
        id={`picker-${mapId}`}
        sx={{
          height: 280,
          width: "100%",
          border: "1px solid",
          borderColor: error ? "error.main" : "divider",
          borderRadius: 1,
        }}
      />
      {latitude != null && longitude != null ? (
        <Typography variant="caption" color="text.secondary">
          Seleccionado: {latitude}, {longitude}
        </Typography>
      ) : (
        <Typography variant="caption" color={error ? "error" : "text.secondary"}>
          {error || "Todavía no hay punto seleccionado."}
        </Typography>
      )}
    </Box>
  );
}
