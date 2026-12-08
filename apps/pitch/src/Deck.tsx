import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { Deck, Slide, fadeTransition } from "spectacle";
import gsap from "gsap";
import { Box, Typography, Button } from "@mui/material";
import { alpha, type SxProps, type Theme } from "@mui/material/styles";
import hummingbird from "../../web/public/brand/hummingbird-orange.svg?url";
import { tonal } from "./tokens";

/**
 * Deck de pitch CORA.
 *
 * Tipografía y color salen del design system del proyecto (`design/tokens.json`,
 * `design/fonts`): Anton para títulos, Inter para texto, Momo Signature para el
 * wordmark. Ningún hex se escribe aquí.
 *
 * Grounds: el taste skill (`design-taste-frontend` 2.5.1) trata un SaaS/fintech
 * como `site-kind: software` → `tech`, donde sí se permiten grounds CSS y glass
 * (`references/backgrounds.md`, `effects-usage.md`). Se usan dos grounds
 * (halo en portada, mist/deep en el resto) + paneles glass con
 * `backdrop-filter`. Nada de esto aplica a `place`/`service` (ahí serían un
 * anti-patrón del propio skill).
 *
 * Layout: sólo MUI (`Box`) — el `Box` de Spectacle es un `div` con
 * styled-components que ignora `component`, así que no puede representar
 * `img`/`table`/`thead`.
 *
 * Narrativa: sigue los 10 mandamientos de Slidebean/Dreamit + los 10 de WP2
 * Investments (`business/03-ejecucion-aceleracion/10-pitch-deck.md` es el plan
 * del que este deck es el cuerpo). Orden elegido para un jurado con
 * inversionistas locales: la prueba (demo + tracción) entra antes del minuto 5,
 * que es el bonus 1 del video.
 */

const WORDMARK_FONT = "'Momo Signature', cursive";

/**
 * Grano: un SVG de `feTurbulence` inline. Los degradados anchos sobre 8 bits
 * muestran bandas concéntricas visibles (posterización); el ruido las rompe sin
 * tocar el degradado. Va en cada ground, detrás del contenido y sin capturar
 * eventos.
 */
const GRAIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/></filter><rect width="180" height="180" filter="url(#n)"/></svg>`;
const GRAIN_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(GRAIN_SVG)}")`;

function Grain() {
  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        inset: 0,
        backgroundImage: GRAIN_URL,
        backgroundRepeat: "repeat",
        opacity: 0.09,
        mixBlendMode: "overlay",
        pointerEvents: "none",
      }}
    />
  );
}

/** Ground: halo centrado (portada). Un solo ground animado por deck. */
function HaloGround() {
  return (
    <Box
      aria-hidden
      sx={{ position: "absolute", inset: "-20%", zIndex: 0, pointerEvents: "none" }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(46% 52% at 50% 40%, ${alpha(tonal.terracota, 0.24)} 0%, ${alpha(
            tonal.durazno,
            0.18,
          )} 45%, transparent 74%)`,
        }}
      />
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          // Segundo foco descentrado: rompe la simetría concéntrica que hacía
          // visible la posterización del degradado principal.
          background: `radial-gradient(38% 42% at 22% 74%, ${alpha(tonal.agua, 0.22)} 0%, transparent 68%)`,
        }}
      />
      <Box
        sx={{
          position: "absolute",
          width: 560,
          height: 560,
          left: "50%",
          top: "42%",
          marginLeft: "-280px",
          marginTop: "-280px",
          borderRadius: "50%",
          background: `radial-gradient(circle at 38% 36%, ${alpha(tonal.terracota, 0.45)} 0%, ${alpha(
            tonal.arcilla,
            0.3,
          )} 55%, ${alpha(tonal.durazno, 0.22)} 100%)`,
          filter: "blur(80px)",
          animation: "cora-drift 26s ease-in-out infinite alternate",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      />
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          // Glow de esquina definido sobre `inset: 0` (no un círculo absoluto):
          // así se desvanece antes del borde del slide y no queda una arista
          // recta donde `overflow: hidden` corta el desenfoque.
          background: `radial-gradient(48% 48% at 100% 100%, ${alpha(tonal.durazno, 0.5)} 0%, transparent 70%)`,
        }}
      />
      <Grain />
      <style>{`@keyframes cora-drift {
        0% { transform: translate3d(-36px, 18px, 0) scale(1); }
        100% { transform: translate3d(36px, -26px, 0) scale(1.1); }
      }`}</style>
    </Box>
  );
}

/** Ground: mist claro para slides de papel. */
function MistGround() {
  return (
    <Box
      aria-hidden
      sx={{ position: "absolute", inset: "-20%", zIndex: 0, pointerEvents: "none" }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(64% 58% at 100% 0%, ${alpha(tonal.durazno, 0.42)} 0%, transparent 62%),
            radial-gradient(52% 52% at 0% 100%, ${alpha(tonal.agua, 0.3)} 0%, transparent 64%)`,
        }}
      />
      <Box
        sx={{
          position: "absolute",
          width: 420,
          height: 420,
          left: -150,
          top: -170,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${alpha(tonal.terracota, 0.16)} 0%, transparent 70%)`,
          filter: "blur(60px)",
        }}
      />
      <Grain />
    </Box>
  );
}

/** Ground: deep para slides oscuros. */
function DeepGround() {
  return (
    <Box
      aria-hidden
      sx={{ position: "absolute", inset: "-20%", zIndex: 0, pointerEvents: "none" }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(85% 75% at 58% 118%, ${alpha(tonal.arcilla, 0.55)} 0%, ${alpha(
            tonal.terracota,
            0.16,
          )} 42%, transparent 72%)`,
        }}
      />
      <Box
        sx={{
          position: "absolute",
          width: 460,
          height: 460,
          left: "32%",
          bottom: -240,
          borderRadius: "50%",
          backgroundColor: alpha(tonal.terracota, 0.3),
          filter: "blur(80px)",
        }}
      />
      <Grain />
    </Box>
  );
}

function Wordmark({ size = 92 }: { size?: number }) {
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1.5 }}>
      <Box
        component="img"
        src={hummingbird}
        alt="Colibrí CORA"
        sx={{ width: size * 1.4, height: "auto", display: "block", flexShrink: 0 }}
      />
      <Box
        component="span"
        // Marca (logotipo): WCAG 2.1 SC 1.4.3 exceptúa explícitamente el texto
        // que forma parte de un logo o nombre de marca de tener contraste
        // mínimo. Se marca para que la auditoría lo distinga del texto real.
        data-logotype="brand"
        sx={{
          fontFamily: WORDMARK_FONT,
          fontWeight: 700,
          color: "primary.main",
          fontSize: size,
          lineHeight: 1,
          textShadow: `0 18px 40px ${alpha(tonal.arcilla, 0.35)}`,
        }}
      >
        cora
      </Box>
    </Box>
  );
}

function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(
      ref.current,
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.7, delay, ease: "power2.out" },
    );
  }, [delay]);
  return <div ref={ref}>{children}</div>;
}

/**
 * Párrafo del deck.
 *
 * `color: inherit` es deliberado: el color lo fija el `textColor` del slide
 * (negro sobre marfil, blanco cálido sobre ink). Si se omitiera, Spectacle
 * heredaría su `textColor` por defecto (`#ebe5da`) y el texto quedaría beige
 * sobre crema (1.15:1, WCAG F).
 */
function P({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Typography variant="body1" sx={{ display: "block", mb: 1.5, color: "inherit", ...sx }}>
      {children}
    </Typography>
  );
}

type Tone = keyof typeof tonal;

type Surface = "paper" | "ink";

/**
 * Superficie del slide activo, para que los paneles sepan sobre qué se
 * compositan. Un panel translúcido sobre `ink` se mezcla con el negro y queda
 * en gris medio (#BABAB6 con alpha 0.72), donde el texto suave cae a 2.6:1.
 * Sabiendo la superficie, el panel sobre `ink` sube su opacidad hasta ser una
 * tarjeta clara de verdad y el texto recupera contraste.
 */
const SurfaceContext = createContext<Surface>("paper");

/** Panel glass: el blur deja ver el ground de atrás. */
function Panel({
  children,
  tone,
  sx,
}: {
  children: ReactNode;
  tone?: Tone;
  sx?: SxProps<Theme>;
}) {
  const base = tone ? tonal[tone] : tonal.blancoCalido;
  // Sobre `ink` el panel necesita ser opaco para seguir siendo una superficie
  // clara; el blur se mantiene porque sigue habiendo ground detrás.
  const onInk = useContext(SurfaceContext) === "ink";
  return (
    <Box
      sx={{
        position: "relative",
        bgcolor: onInk ? alpha(base, 0.94) : alpha(base, tone ? 0.62 : 0.72),
        backdropFilter: "blur(18px) saturate(1.05)",
        WebkitBackdropFilter: "blur(18px) saturate(1.05)",
        border: "1px solid",
        borderColor: alpha(tonal.borde, 0.9),
        boxShadow: `0 28px 60px -36px ${alpha(tonal.negro, 0.5)}`,
        // El panel es siempre una superficie clara: fija el color de texto para
        // que un panel sobre un slide `ink` no herede blanco sobre blanco.
        color: tonal.negro,
        p: { xs: 2.5, md: 3 },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

function SlideShell({
  kicker,
  title,
  surface = "paper",
  accent = tonal.terracota,
  children,
}: {
  kicker?: string;
  title: string;
  surface?: Surface;
  accent?: string;
  children: ReactNode;
}) {
  const ink = surface === "ink";
  return (
    <Slide
      backgroundColor={ink ? tonal.negro : tonal.marfil}
      // Spectacle hereda `textColor = 'primary'` (#ebe5da) por defecto: se fija
      // explícitamente para que el texto sin color propio tenga contraste real.
      textColor={ink ? tonal.blancoCalido : tonal.negro}
    >
      <SurfaceContext.Provider value={surface}>
      <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
        {ink ? <DeepGround /> : <MistGround />}
        <Box
          sx={{
            position: "relative",
            zIndex: 1,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            justifyContent: "center",
            px: { xs: 6, md: 9 },
            py: 5,
          }}
        >
          {kicker ? (
            // Chip sólido: terracota con texto negro = 6.1:1. El terracota como
            // color de texto sobre marfil solo llega a 2.5:1, así que el acento
            // se expresa como relleno, no como tipografía pequeña.
            <Typography
              variant="subtitle2"
              sx={{
                mb: 1.5,
                px: 1.25,
                py: 0.5,
                bgcolor: accent,
                color: tonal.negro,
                fontWeight: 600,
              }}
            >
              {kicker}
            </Typography>
          ) : null}
          <Reveal>
            <Typography
              variant="h2"
              sx={{ color: ink ? "tonal.blancoCalido" : "text.primary", mb: 1.5 }}
            >
              {title}
            </Typography>
          </Reveal>
          <Box
            sx={{
              width: 104,
              height: 5,
              mb: 3,
              // Regla sólida, no degradado: un trazo corto que se desvanece se
              // lee como un artefacto, no como una decisión.
              backgroundColor: accent,
            }}
          />
          <Box sx={{ width: "100%" }}>{children}</Box>
        </Box>
      </Box>
      </SurfaceContext.Provider>
    </Slide>
  );
}

/** Métrica grande + etiqueta. Los números van en arcilla (4.39:1 a 36px). */
function Stat({
  value,
  label,
  tone,
}: {
  value: string;
  label: string;
  tone?: Tone;
}) {
  return (
    <Panel tone={tone ?? "arena"} sx={{ flex: 1 }}>
      <Typography variant="h3" sx={{ color: "tonal.arcilla", lineHeight: 1.1 }}>
        {value}
      </Typography>
      <Typography variant="body2" sx={{ mt: 1, color: "text.primary" }}>
        {label}
      </Typography>
    </Panel>
  );
}

/** Fila etiqueta/valor para la aritmética del TAM (números tabulares). */
function CalcRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: 2,
        py: 0.75,
        borderBottom: `1px solid ${alpha(tonal.negro, 0.12)}`,
      }}
    >
      <Typography variant="body2" sx={{ color: "text.primary" }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontVariantNumeric: "tabular-nums",
          fontWeight: strong ? 600 : 400,
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

/** Etiqueta pequeña en mayúsculas (encabezado de columna o "antes/ahora"). */
function Label({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="caption"
      sx={{ display: "block", color: tonal.textoSuave, fontWeight: 600, letterSpacing: "0.06em" }}
    >
      {children}
    </Typography>
  );
}

/**
 * Competencia: filas = beneficios medibles ordenados por razón de compra
 * (mandamiento 5). Ninguna celda es un puntaje inventado: todas son
 * capacidades binarias o "parcial", verificables contra el producto de cada
 * competidor.
 */
const COMPETITION_ROWS: Array<[string, string, string, string]> = [
  ["Evidencia de entrega ligada al desembolso", "Sí", "No", "No"],
  ["Escrow on-chain", "Sí", "No", "No"],
  ["Aprobación multi-firmante independiente", "Sí", "No", "No"],
  ["El donante verifica el comprobante", "Sí", "Parcial", "Parcial"],
];

const TEAM: Array<{ name: string; role: string }> = [
  { name: "Angie Alpízar Porras", role: "Producto / negocio" },
  { name: "Elian Camilo Fajardo Gutierrez", role: "Ingeniería / contratos" },
  { name: "Daniel Emil Elizondo", role: "Ingeniería / API" },
  { name: "María del Mar Díaz Ruiz", role: "Contacto / producto" },
  { name: "Andrés Peña Castillo", role: "Ingeniería / integración" },
];

export function PitchDeck() {
  return (
    <Deck transition={fadeTransition}>
      {/* 1 · Portada */}
      <Slide backgroundColor={tonal.marfil} textColor={tonal.negro}>
        <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
          <HaloGround />
          <Box
            sx={{
              position: "relative",
              zIndex: 1,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              px: 6,
            }}
          >
            <Reveal>
              <Wordmark />
            </Reveal>
            <Reveal delay={0.15}>
              <Typography
                variant="h4"
                sx={{
                  mt: 3,
                  color: "text.primary",
                  textAlign: "center",
                  letterSpacing: "0.01em",
                }}
              >
                Probamos el desembolso, no solo la recaudación
              </Typography>
            </Reveal>
            <Reveal delay={0.25}>
              <Typography
                variant="body1"
                sx={{ mt: 2, color: "text.primary", textAlign: "center", maxWidth: 720 }}
              >
                Cada aporte humanitario queda atado a una entrega evidenciada y a una liberación
                on-chain.
              </Typography>
            </Reveal>
            <Reveal delay={0.4}>
              {/* Separación explícita: un `mt` dentro del wrapper no se colapsa
                  y el pie quedaba pegado al párrafo. */}
              <Box sx={{ height: 34 }} />
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Equipo CORA · Hackathón Stellar 2026
              </Typography>
            </Reveal>
          </Box>
        </Box>
      </Slide>

      {/* 2 · Problema (mandamiento 1: con evidencia) */}
      <SlideShell kicker="Mandamiento 1 · El problema" title="El problema">
        <Typography variant="h5" sx={{ color: "secondary.main", mb: 3, maxWidth: 980 }}>
          Nadie puede demostrar qué pasó con el dinero después de que salió de la campaña
        </Typography>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          <Stat
            value="0 de 3"
            label="plataformas comparadas (crowdfunding y rails de desembolso) exponen evidencia de entrega ligada al desembolso"
          />
          <Stat
            value="Post-hoc"
            label="la verificación llega al cerrar la campaña, como reporte del operador, no como prueba"
          />
          <Stat
            value="Off-chain"
            label="la prueba vive en un PDF o una foto que el donante no puede verificar por su cuenta"
          />
        </Box>
        <P sx={{ mt: 3, mb: 0 }}>
          <strong>El escrow no lo resuelve:</strong> garantiza que el dinero salga, no que llegue a
          una entrega real. Es el medio; la evidencia es el producto.
        </P>
      </SlideShell>

      {/* 3 · Solución + insight único (mandamiento 2) */}
      <SlideShell kicker="Mandamiento 2 · La solución" title="La solución">
        <Panel sx={{ mb: 2.5, borderLeft: `4px solid ${tonal.terracota}` }}>
          <Label>INSIGHT ÚNICO</Label>
          <Typography variant="h5" sx={{ mt: 0.5, color: "text.primary" }}>
            Todos prueban que recaudaste. Nosotros probamos que entregaste.
          </Typography>
        </Panel>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          {[
            {
              n: "1",
              t: "Custodia",
              d: "El aporte entra a un escrow on-chain, no a la cuenta del operador.",
            },
            {
              n: "2",
              t: "Evidencia",
              d: "Imágenes y PDF de la entrega, con hash, atados a la solicitud.",
            },
            {
              n: "3",
              t: "Aprobación",
              d: "Multi-firmante: quien solicita no puede aprobar.",
            },
            {
              n: "4",
              t: "Liberación",
              d: "El escrow libera solo contra entrega evidenciada y aprobada.",
            },
          ].map((step) => (
            <Panel key={step.n} sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ color: "tonal.arcilla", lineHeight: 1 }}>
                {step.n}
              </Typography>
              <Typography variant="h6" sx={{ mt: 1, color: "text.primary" }}>
                {step.t}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {step.d}
              </Typography>
            </Panel>
          ))}
        </Box>
      </SlideShell>

      {/* 4 · Demo por caso de uso (mandamiento 7) */}
      <SlideShell kicker="Mandamiento 7 · Demo por caso de uso" title="El producto">
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          {[
            {
              tone: undefined,
              role: "Operador de ONG",
              before: "Reportes en Excel que nadie puede auditar.",
              after: "Sube la evidencia; el hash queda atado a la solicitud.",
              screen: "/organizacion/campanas/[id]/materiales",
            },
            {
              tone: "agua" as Tone,
              role: "Donante",
              before: "Ve “% financiado” y nada más.",
              after: "Sigue el estado hasta el desembolso y el comprobante.",
              screen: "/cuenta/donativos",
            },
            {
              tone: "durazno" as Tone,
              role: "Proveedor",
              before: "Factura y espera.",
              after: "Earmark a proveedor aprobado; cobra contra cumplimiento.",
              screen: "Flujo de desembolso",
            },
          ].map((c) => (
            <Panel key={c.role} tone={c.tone as Tone | undefined} sx={{ flex: 1 }}>
              <Label>{c.role.toUpperCase()}</Label>
              <Typography variant="body1" sx={{ mt: 1, mb: 0.5 }}>
                <strong>Antes:</strong> {c.before}
              </Typography>
              <Typography variant="body1" sx={{ mb: 1.5 }}>
                <strong>Ahora:</strong> {c.after}
              </Typography>
              <Typography variant="caption" sx={{ color: tonal.textoSuave }}>
                {c.screen}
              </Typography>
            </Panel>
          ))}
        </Box>
        <P sx={{ mt: 2.5, mb: 0 }}>
          Un rol, un problema, una pantalla. Nada de features: el flujo que el jurado puede abrir
          hoy.
        </P>
      </SlideShell>

      {/* 5 · Tracción temprana (bonus 1: en los primeros 5 minutos) */}
      <SlideShell kicker="Bonus · Tracción" title="Tracción">
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          <Stat value="4" label="capas verificadas: cliente · proxy · backend · contrato" tone="arena" />
          <Stat value="13/13" label="pruebas del proxy en verde" tone="agua" />
          <Stat value="Verde" label="CI del monorepo: typecheck, tests, contratos" tone="durazno" />
          <Stat value="0" label="imports de @stellar/stellar-sdk en la UI: todo cruza el proxy" />
        </Box>
        <P sx={{ mt: 3, mb: 0 }}>
          No es un mockup: es el monorepo que el jurado puede clonar. El contrato propio y el escrow
          en vivo están en la lista de lo que todavía falta, y lo decimos en la última diapositiva.
        </P>
      </SlideShell>

      {/* 6 · Por qué ahora · por qué Stellar */}
      <SlideShell kicker="El momento" title="Por qué ahora">
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          <Panel tone="agua" sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ color: "text.primary", mb: 1.5 }}>
              Qué cambió
            </Typography>
            {[
              "USDC y las stablecoins ya son rails de pago reales, no un experimento.",
              "La transparencia pasó de buena práctica a requisito de compliance para quien recibe fondos.",
              "La infraestructura humanitaria on-chain todavía es incipiente: el que define el estándar, lo captura.",
            ].map((t) => (
              <P key={t} sx={{ fontSize: "1rem", mb: 1 }}>
                {t}
              </P>
            ))}
          </Panel>
          <Panel tone="durazno" sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ color: "text.primary", mb: 1.5 }}>
              Por qué Stellar
            </Typography>
            {[
              "Costo por transacción de fracciones de centavo: el fee no se come el desembolso.",
              "USDC nativo y anclas SEP-24/SEP-31: el donante aporta y el proveedor cobra en la misma red.",
              "Trustless Work ya resuelve el escrow multi-firmante: no reinventamos la custodia, la conectamos.",
            ].map((t) => (
              <P key={t} sx={{ fontSize: "1rem", mb: 1 }}>
                {t}
              </P>
            ))}
          </Panel>
        </Box>
      </SlideShell>

      {/* 7 · Mercado bottom-up (mandamiento 4) */}
      <SlideShell kicker="Mandamiento 4 · Bottom-up" title="Tamaño de mercado">
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          <Panel sx={{ flex: 1.25 }}>
            <Label>LA CUENTA</Label>
            <Typography variant="body2" sx={{ mt: 0.5, mb: 1.5, color: tonal.textoSuave }}>
              TAM = ONG activas × desembolsos por ONG al año × ticket × fee
            </Typography>
            <CalcRow label="ONG activas en LATAM" value="2.000  · supuesto" />
            <CalcRow label="Desembolsos por ONG al año" value="12  · supuesto" />
            <CalcRow label="Ticket promedio por desembolso" value="USD 5.000  · supuesto" />
            <CalcRow label="Fee de plataforma" value="150 bps  · parametrizable" />
            <Typography variant="caption" sx={{ display: "block", mt: 1.5, color: tonal.textoSuave }}>
              Los cuatro inputs están declarados, no citados de un reporte. Cambiá cualquiera y la
              fórmula sigue siendo la misma.
            </Typography>
          </Panel>
          <Panel tone="arena" sx={{ flex: 1 }}>
            <Label>RESULTADO</Label>
            <Box sx={{ mt: 1.5 }}>
              <Typography variant="h4" sx={{ color: "tonal.arcilla" }}>
                USD 1,8 M
              </Typography>
              <Typography variant="body2" sx={{ mb: 1.5 }}>
                TAM anual del corredor completo
              </Typography>
              <Typography variant="h5" sx={{ color: "text.primary" }}>
                USD 450 k
              </Typography>
              <Typography variant="body2" sx={{ mb: 1.5 }}>
                SAM: ONG ya sobre rails USDC (25 %)
              </Typography>
              <Typography variant="h5" sx={{ color: "text.primary" }}>
                USD 2.700
              </Typography>
              <Typography variant="body2">
                SOM año 1: 3 ONG del piloto (USD 900 por ONG)
              </Typography>
            </Box>
          </Panel>
        </Box>
      </SlideShell>

      {/* 8 · Modelo + números (mandamiento 8) */}
      <SlideShell kicker="Mandamiento 8 · Números con confianza" title="Modelo y números">
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          <Panel tone="agua" sx={{ flex: 1 }}>
            <Label>CÓMO SE COBRA</Label>
            <P sx={{ mt: 1, fontSize: "1rem" }}>
              Fee en puntos base sobre cada desembolso, <strong>parametrizable por campaña</strong>
              {" "}(<code>platform_fee_bps</code>); si no se define, usa el default del sistema
              {" "}<strong>0</strong> y el objetivo es <strong>150 bps</strong>.
            </P>
            <P sx={{ fontSize: "1rem", mb: 0 }}>
              Ingreso por desembolso = USD 5.000 × 1,5 % = <strong>USD 75</strong>. Por ONG al año ={" "}
              <strong>USD 900</strong>.
            </P>
          </Panel>
          <Panel sx={{ flex: 1 }}>
            <Label>NIVEL DE CONFIANZA</Label>
            <Box sx={{ mt: 1 }}>
              <CalcRow label="Costo por desembolso" value="80 %" strong />
              <CalcRow label="Ticket promedio" value="40 %" strong />
              <CalcRow label="Volumen de ONG" value="25 %" strong />
            </Box>
            <Typography variant="caption" sx={{ display: "block", mt: 1.5, color: tonal.textoSuave }}>
              100 % = apostaría el sueldo. El volumen es lo que menos sabemos: no hay pilotos.
            </Typography>
          </Panel>
        </Box>
        <P sx={{ mt: 2.5, mb: 0 }}>
          <strong>Sin ARR todavía:</strong> el fee va en 0 y no hay ingresos. Los tres supuestos son
          12 desembolsos por ONG al año, USD 5.000 de ticket y 150 bps de fee.
        </P>
      </SlideShell>

      {/* 9 · Competencia (mandamiento 5: tabla, no magic quadrant) */}
      <SlideShell kicker="Mandamiento 5 · Tabla, no magic quadrant" title="Competencia">
        <Panel tone="arena" sx={{ p: 0, border: `1px solid ${alpha(tonal.negro, 0.12)}` }}>
          <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
            <Box component="thead">
              <Box component="tr">
                {["Beneficio", "CORA", "Crowdfunding", "SDP / rails"].map((h) => (
                  <Box
                    component="th"
                    key={h}
                    sx={{
                      p: 1.75,
                      textAlign: "left",
                      // Relleno sólido (no gradiente): el fondo declarado es el
                      // fondo real, así que el contraste es verificable.
                      backgroundColor: tonal.negro,
                      color: tonal.blancoCalido,
                      borderBottom: `2px solid ${tonal.terracota}`,
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 600,
                      fontSize: "0.95rem",
                      letterSpacing: "0.02em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </Box>
                ))}
              </Box>
            </Box>
            <Box component="tbody">
              {COMPETITION_ROWS.map((row) => (
                <Box component="tr" key={row[0]}>
                  {row.map((cell, j) => (
                    <Box
                      component="td"
                      key={cell + String(j)}
                      sx={{
                        p: 1.75,
                        fontSize: "1rem",
                        borderBottom: `1px solid ${alpha(tonal.negro, 0.12)}`,
                        bgcolor:
                          j === 1
                            ? alpha(tonal.terracota, 0.34)
                            : alpha(tonal.blancoCalido, 0.82),
                        fontWeight: j === 0 || j === 1 ? 600 : 400,
                        color: "text.primary",
                      }}
                    >
                      {cell}
                    </Box>
                  ))}
                </Box>
              ))}
            </Box>
          </Box>
        </Panel>
        <P sx={{ mt: 2, mb: 0, color: "text.secondary" }}>
          Filas ordenadas por razón de compra y expresadas como capacidades, no como puntajes
          inventados. Crowdfunding prueba la recaudación; SDP mueve el desembolso sin atarlo a una
          entrega.
        </P>
      </SlideShell>

      {/* 10 · Valor 10x (mandamiento 3) — slide ink: el momento fuerte del deck */}
      <SlideShell kicker="Mandamiento 3 · 10x, no 10 %" title="Valor 10X" surface="ink">
        <Typography variant="h1" sx={{ color: "primary.main", lineHeight: 1, mb: 2 }}>
          0 → 1
        </Typography>
        <P sx={{ fontSize: "1.35rem", maxWidth: 900 }}>
          No es una mejora marginal: es una capacidad que hoy no existe.
        </P>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 3, mt: 1 }}>
          {[
            {
              t: "Producto",
              d: "0 comprobantes por desembolso hoy. 1 comprobante con hash por desembolso con CORA.",
            },
            {
              t: "Costo",
              d: "Verificar deja de ser una auditoría manual y pasa a ser una lectura.",
            },
            {
              t: "Distribución",
              d: "El donante no confía en un reporte: confía en lo que puede abrir.",
            },
          ].map((col) => (
            <Box key={col.t} sx={{ flex: 1 }}>
              <Typography variant="h6" sx={{ color: "tonal.arena", mb: 0.5 }}>
                {col.t}
              </Typography>
              <Typography variant="body2" sx={{ color: "tonal.blancoCalido" }}>
                {col.d}
              </Typography>
            </Box>
          ))}
        </Box>
      </SlideShell>

      {/* 11 · Go-to-market (mandamiento 6) */}
      <SlideShell kicker="Mandamiento 6 · Go-to-market" title="Estrategia de mercado">
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          <Panel sx={{ flex: 1.3 }}>
            <Label>CARACTERÍSTICA → POR QUÉ IMPORTA</Label>
            <Box sx={{ mt: 1 }}>
              <CalcRow
                label="Ya mueve dinero de terceros"
                value="hay desembolsos que auditar"
              />
              <CalcRow
                label="Depende de donantes"
                value="la confianza es su activo comercial"
              />
              <CalcRow
                label="Opera donde hay USDC"
                value="no hay que construir rampa fiat"
              />
            </Box>
          </Panel>
          <Panel tone="durazno" sx={{ flex: 1 }}>
            <Label>PRIMER SEGMENTO</Label>
            <Typography variant="h5" sx={{ mt: 1, color: "text.primary" }}>
              1 corredor · 1 tipo de desastre · 3 ONG verificadas
            </Typography>
            <Typography variant="body2" sx={{ mt: 1.5, mb: 0 }}>
              Después: más corredores → más tipos de desastre → proveedores locales. Canales:
              ecosistema Stellar y SCF, red humanitaria local, hackathones.
            </Typography>
          </Panel>
        </Box>
      </SlideShell>

      {/* 12 · Equipo (bonus 3: quién es full-time, part-time y advisor) */}
      <SlideShell kicker="Bonus · Equipo" title="Equipo">
        {/* Grid de 3 columnas fijas: con `flex-wrap` los dos últimos paneles se
            estiraban al doble de ancho y rompían la retícula. */}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 2 }}>
          {TEAM.map((person) => (
            <Panel key={person.name} tone="arena" sx={{ py: 2 }}>
              <Typography variant="subtitle1" sx={{ color: "text.primary" }}>
                {person.name}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {person.role}
              </Typography>
              <Typography variant="caption" sx={{ color: tonal.textoSuave }}>
                Tiempo parcial
              </Typography>
            </Panel>
          ))}
        </Box>
        <P sx={{ mt: 2.5, mb: 0, color: "text.secondary" }}>
          Los cinco somos fundadores a tiempo parcial; hoy no hay advisors. Sin fotos que insinúen
          dedicación completa.
        </P>
      </SlideShell>

      {/* 13 · Visión (mandamiento 10: sin estrategia de salida) */}
      <SlideShell kicker="Mandamiento 10 · Visión a 3-5 años" title="Visión">
        <Panel sx={{ mb: 2.5 }}>
          <Typography variant="h5" sx={{ color: "text.primary", mb: 1 }}>
            El estándar del desembolso verificable en la ayuda humanitaria de LATAM.
          </Typography>
          <P sx={{ mb: 0 }}>
            En 3-5 años, ninguna campaña se cierra sin poder mostrar qué se entregó y quién lo
            aprobó.
          </P>
        </Panel>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
          {[
            { t: "Workflow", d: "Se vuelve el sistema donde ocurre el desembolso." },
            { t: "Regulatory", d: "El registro con hash es la evidencia que el auditor pide." },
            { t: "Data", d: "Qué se entregó, a quién y a qué costo, en un solo lugar." },
            { t: "Network", d: "Cada ONG y proveedor que entra hace más útil la red." },
          ].map((m) => (
            <Panel key={m.t} tone="agua" sx={{ flex: 1, py: 2 }}>
              <Typography variant="h6" sx={{ color: "text.primary" }}>
                {m.t}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {m.d}
              </Typography>
            </Panel>
          ))}
        </Box>
      </SlideShell>

      {/* 14 · Cierre: qué buscamos + lo que aún no tenemos (WP2: no esconder defectos) */}
      <Slide backgroundColor={tonal.negro} textColor={tonal.blancoCalido}>
        <SurfaceContext.Provider value="ink">
        <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
          <DeepGround />
          <Box
            sx={{
              position: "relative",
              zIndex: 1,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              px: { xs: 6, md: 9 },
            }}
          >
            <Typography variant="h2" sx={{ color: "primary.main" }}>
              Qué buscamos
            </Typography>
            <Box
              sx={{
                width: 104,
                height: 5,
                my: 2.5,
                backgroundColor: tonal.terracota,
              }}
            />
            <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 2 }}>
              <Panel sx={{ flex: 1 }}>
                <Label>LO QUE BUSCAMOS</Label>
                <P sx={{ mt: 1, mb: 0.5, fontSize: "1rem" }}>
                  Un piloto con 1 ONG y 1 proveedor reales.
                </P>
                <P sx={{ mb: 0.5, fontSize: "1rem" }}>
                  Introducciones a la red humanitaria local.
                </P>
                <P sx={{ mb: 0, fontSize: "1rem" }}>SCF Build Award para la v2.</P>
              </Panel>
              {/* Misma superficie clara que el panel vecino: el contraste entre
                  ambos se marca con el borde, no con un relleno más oscuro que
                  parecía un error de composición sobre el fondo ink. */}
              <Panel sx={{ flex: 1, borderLeft: `3px solid ${tonal.arcilla}` }}>
                <Label>LO QUE AÚN NO TENEMOS</Label>
                <P sx={{ mt: 1, mb: 0.5, fontSize: "1rem" }}>
                  Escrow en vivo: la integración está lista; la demo depende de credenciales del
                  proveedor, en trámite.
                </P>
                <P sx={{ mb: 0.5, fontSize: "1rem" }}>
                  Contrato Soroban propio: hoy es un placeholder.
                </P>
                <P sx={{ mb: 0, fontSize: "1rem" }}>Entrevistas de mercado: van en la v2.</P>
              </Panel>
            </Box>
            <Typography variant="body2" sx={{ mt: 3, color: "tonal.arena" }}>
              María del Mar Díaz Ruiz — maria.diaz.ruiz@est.una.ac.cr · Equipo CORA · Hackathón
              Stellar 2026
            </Typography>
            <Button
              variant="contained"
              color="primary"
              sx={{ mt: 2.5, alignSelf: "flex-start" }}
              href="https://github.com/ilovejdg2-lang/PuraVidaHackathon"
              target="_blank"
              rel="noreferrer"
            >
              Ver código
            </Button>
          </Box>
        </Box>
        </SurfaceContext.Provider>
      </Slide>
    </Deck>
  );
}
