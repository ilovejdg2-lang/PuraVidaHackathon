"use client";

import { useMemo } from "react";
import { Box, Typography } from "@mui/material";
import { qrMatrix } from "@humanitarian-platform/shared";

export function QrLabel({
  text,
  size = 168,
}: {
  text: string;
  size?: number;
}) {
  const result = useMemo(() => {
    try {
      return { matrix: qrMatrix(text), error: null as string | null };
    } catch (cause) {
      return {
        matrix: null,
        error:
          cause instanceof Error
            ? cause.message
            : "No se pudo dibujar el QR",
      };
    }
  }, [text]);

  if (!result.matrix) {
    return (
      <Box
        role="img"
        aria-label={`Código ${text} (escribilo a mano)`}
        sx={{
          width: size,
          height: size,
          border: "2px dashed #333",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: 1,
          bgcolor: "#fafafa",
        }}
      >
        <Typography variant="caption" align="center" sx={{ color: "#111" }}>
          QR no disponible.
          <br />
          Escribí a mano:
          <br />
          <strong style={{ fontFamily: "monospace", fontSize: "0.95rem" }}>
            {text}
          </strong>
          {result.error ? (
            <>
              <br />
              {result.error}
            </>
          ) : null}
        </Typography>
      </Box>
    );
  }

  const matrix = result.matrix;
  const n = matrix.length;
  const cells = [];
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      if (matrix[y]?.[x]) {
        cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />);
      }
    }
  }
  return (
    <svg
      viewBox={`-4 -4 ${n + 8} ${n + 8}`}
      width={size}
      height={size}
      role="img"
      aria-label={`Código QR del paquete ${text}`}
    >
      <rect x={-4} y={-4} width={n + 8} height={n + 8} fill="#fff" />
      <g fill="#111">{cells}</g>
    </svg>
  );
}
