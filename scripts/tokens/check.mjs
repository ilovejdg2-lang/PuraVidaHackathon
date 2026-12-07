/**
 * SSOT enforcement check (CI + prebuild/predev).
 *
 * Fails when the token cascade is broken:
 *  1. Hardcoded hex in apps/web/src | apps/web/app that is not a resolved token
 *     value and is not in a documented " justified-exception file.
 *  2. docs.json -> colors does not match the resolved token values.
 *  3. design/README.md is not in sync with tokens/tokens.json (regenerated in
 *     memory and compared).
 *
 * Allowed hex sources: docs-site/generated/, apps/web/src/theme/generated/, plus the
 * justified exceptions listed below (functional contrast / external brand asset).
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { root, sourcePath, flattenColors } from "./lib.mjs";
import { renderReadme } from "./build-readme.mjs";

const HEX_RE = /#[0-9a-fA-F]{3,8}\b/g;

/** Files with hardcoded hex that are intentionally exempt. Each entry documents why. */
const JUSTIFIED_EXCEPTIONS = {
  "apps/web/src/materials/atoms/QrLabel.tsx":
    "QR / print label monochrome contrast (#333, #fafafa, #111, #fff) — functional contrast, not brand palette.",
  "apps/web/src/auth/atoms/GoogleMark.tsx":
    "Google identity provider logo SVG — official third-party brand colors (#FFC107, #FF3D00, #4CAF50, #1976D2).",
  "apps/web/app/cuenta/donativos/materiales/aportes/[id]/etiquetas/LabelsPrintView.tsx":
    "Printable label monochrome (#fff print surfaces, #191919 ink) — print rendering, not brand palette.",
  "apps/web/app/cuenta/donativos/History.tsx":
    "Print-mode monochrome (#fff print surfaces) — print rendering, not brand palette.",
  "apps/web/app/cuenta/account.tsx":
    "Wallet dark-panel surface variant (#303030 intermediate gray, not yet tokenized) + token-dark overrides.",
};

async function readRecursive(dir, acc = []) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      await readRecursive(full, acc);
    } else if (/\.(ts|tsx|css)$/.test(e.name)) {
      acc.push(full);
    }
  }
  return acc;
}

function normalizeHex(h) {
  return h.toLowerCase();
}

let failures = [];

function fail(msg) {
  failures.push(msg);
}

async function checkHardcodedHex(dict) {
  const { light, dark, gray, brand } = flattenColors(dict);
  const allowedSet = new Set(
    [...Object.values(light), ...Object.values(dark), ...Object.values(gray), ...Object.values(brand)]
      .filter((v) => typeof v === "string" && v.startsWith("#"))
      .map(normalizeHex),
  );
  allowedSet.add("#ffffff");
  allowedSet.add("#000000");

  const roots = [
    path.join(root, "apps/web/src"),
    path.join(root, "apps/web/app"),
  ];
  for (const rootDir of roots) {
    const files = await readRecursive(rootDir);
    for (const file of files) {
      const rel = path.relative(root, file);
      // Skip generated artifacts (owned by the build).
      if (rel.includes("theme/generated") || rel.includes("tokens/generated") || rel.includes("docs-site/generated")) continue;

      const content = await readFile(file, "utf8");
      const relPosix = rel.split(path.sep).join("/");
      const exceptionReason = JUSTIFIED_EXCEPTIONS[relPosix];
      const matches = content.match(HEX_RE) ?? [];
      for (const m of matches) {
        if (allowedSet.has(normalizeHex(m))) continue;
        if (exceptionReason) continue;
        fail(
          `Hardcoded hex ${m} in ${relPosix} is not a resolved token (add it to tokens.json, ` +
            `or document it as a justified exception in scripts/tokens/check.mjs).`,
        );
      }
    }
  }
}

async function checkDocsColors(dict) {
  const { light } = flattenColors(dict);
  const docsPath = path.join(root, "docs.json");
  let docs;
  try {
    docs = JSON.parse(await readFile(docsPath, "utf8"));
  } catch {
    fail("Could not read docs.json");
    return;
  }
  const expected = {
    primary: normalizeHex(light.primary),
    light: normalizeHex(light.background),
    dark: normalizeHex(light.foreground),
  };
  for (const key of Object.keys(expected)) {
    const actual = normalizeHex(docs.colors?.[key] ?? "");
    if (actual !== expected[key]) {
      fail(
        `docs.json colors.${key} = ${docs.colors?.[key]} but SSOT resolves to ${expected[key]} ` +
          `(semantic.light.${key === "light" ? "background" : key === "dark" ? "foreground" : "primary"}).`,
      );
    }
  }
}

async function checkReadmeSync(dict) {
  const current = await readFile(path.join(root, "design/README.md"), "utf8");
  const regenerated = renderReadme(dict);
  if (current !== regenerated) {
    fail(
      "design/README.md is out of sync with tokens/tokens.json. Run `pnpm tokens:build` " +
        "(or `pnpm tokens:readme`) and commit the regenerated README.",
    );
  }
}

async function main() {
  const dict = JSON.parse(await readFile(sourcePath, "utf8"));
  await checkHardcodedHex(dict);
  await checkDocsColors(dict);
  await checkReadmeSync(dict);

  if (failures.length > 0) {
    console.error(`[tokens:check] SSOT cascade broken (${failures.length} problem(s)):`);
    for (const f of failures) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }
  console.log("tokens:check OK — SSOT cascade is consistent.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
