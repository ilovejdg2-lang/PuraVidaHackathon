# Testing — paquete compartido (`packages/shared`)

Este documento describe la cobertura de tests unitarios del paquete
**`packages/shared`** (dominio liviano compartido entre `apps/web` y
`apps/api`). Los tests viven junto a cada módulo en `packages/shared/test/**`.

## Stack

- **Vitest** (v4) con `globals: true`. Configuración en
  `packages/shared/vitest.config.ts`.
- Los archivos de test usan la convención `*.spec.ts`. Se filtran con
  `include: ["test/**/*.spec.ts"]`.

## Comandos

```bash
# Desde la raíz del monorepo:
pnpm --filter @humanitarian-platform/shared test        # ejecuta una vez
pnpm --filter @humanitarian-platform/shared test:watch  # watch mode

# Gates de calidad del paquete:
pnpm --filter @humanitarian-platform/shared build
pnpm --filter @humanitarian-platform/shared typecheck
pnpm --filter @humanitarian-platform/shared lint
```

El build (`tsc -p tsconfig.json`) solo compila `src/`, de modo que los tests
no se emiten a `dist/` y no afectan el empaquetado.

## Cobertura

| Módulo | Funciones / entidades cubiertas |
| --- | --- |
| `money.ts` | `parseMoney`, `formatMoney`, `assertPositiveMoney`, `addMoney`, `subMoney`, `maxMoney`, `minMoney`, `moneyCmp`, `progressBasisPoints`, `progressPercentLabel`, `remainingToGoal` |
| `trustless-work.ts` | `address`, `amount`, `deployPayload`, `fundPayload`, `USDC_ISSUER` |
| `qr-label.ts` | `qrMatrix` (matriz 21×21, normalización, finder patterns, validación de longitud y alfabeto) |
| `materials.ts` | `parseQuantity`, `formatQuantity`, `assertPositiveQuantity`, `pendingToReceive`, `availableForNewPledges`, `materialCoverage`, `applyPartialReceive`, códigos públicos (`normalizePublicCode`, `isPublicCode`, `publicCodePrefix`, `formatPublicCode`, `publicCodeFromBytes`), `assertContributionLines`, `assertPackagingPlan`, `applyPackageAccept`, `assertDistributable` |
| `geo-mail.ts` | `profileWantsCampaignMail` |
| `latam-geo.ts` | catálogo/`LATAM_COUNTRY_CODES`, `LATAM_COUNTRY_BOUNDS`, `LATAM_MAP_BOUNDS`, `CR_CANTONS`, `isLatamCountryCode`, `latamCountryName`, `latamCountryBounds`, `findCrCanton`, `isContactComplete`, `campaignAllowsDonorCountry` |
| `transparency.ts` | `buildTransparencyMetrics`, `assertCustodyAllowsDisbursement`, `remainingCustodyAfter`, `canTransitionDisbursement` |
| `campaigns.ts` | `canTransitionCampaignStatus`, `isPublicCampaignStatus`, `acceptsDonations`, `donationBlockReason`, `escrowOperatorNextStep`, `buildCampaignProgress` |

## Convenciones

- Tests **BDD-legibles** con nombres `Given … / When … / Then …` (en español,
  consistente con el dominio y los mensajes del código).
- Se validan tanto los caminos felices como los invariantes: rangos, decimales
  (escala 7 para dinero, 4 para cantidades de materiales), alfabetos de
  direcciones Stellar y códigos públicos, y transiciones de estado.
- Sin catches silenciosos: cada caso de error verifica el mensaje específico.

## Notas

- `packages/shared` está fuera del grafo de `apps/*`; los tests del paquete son
  independientes de la API y de la UI.
- Ver también `docs/engineering/git-workflow.md` para el flujo de ramas antes de
  abrir un PR con cambios en este paquete.
