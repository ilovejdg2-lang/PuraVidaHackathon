/**
 * Loads Leaflet in the browser.
 *
 * Leaflet 1.9.4 publishes the UMD source build as `main`
 * (`dist/leaflet-src.js`). Next emits that file as its own async chunk and
 * the browser hits the dev chunk-load timeout. `next.config.ts` aliases this
 * import to the ESM build. Call only after mount — Leaflet reads `window`
 * while the module is evaluated.
 */
export function loadLeaflet(): Promise<typeof import("leaflet")> {
  return import("leaflet");
}
