# Design tokens SSOT

`tokens/tokens.json` is the **single source of truth** for color/shape across:

| Consumer | Artifact |
| --- | --- |
| Holocron (theme + Pele Mermaid) | `tokens/generated/holocron-tokens.css` → imported by root `style.css` |
| Material UI (`apps/web`) | `tokens/generated/mui-palette.json` → `grayscaleTheme.ts` |

Base palette = **grayscale** until brand tokens are decided.

```bash
pnpm tokens:build
```

Do not hand-edit files under `tokens/generated/`.
