# Tokens de diseño

`tokens/tokens.json` es el archivo maestro de color y forma para:

| Quién lo consume | Qué genera |
| --- | --- |
| Holocron (tema + diagramas Pele) | `tokens/generated/holocron-tokens.css` → importado desde `style.css` |
| Material UI (`apps/web`) | `tokens/generated/mui-palette.json` → `grayscaleTheme.ts` |

La paleta base está en **escala de grises** hasta que el equipo defina marca.

Regenerar después de cambiar el JSON:

```bash
pnpm tokens:build
```

No edites a mano lo que hay bajo `tokens/generated/` — se sobrescribe en el build.