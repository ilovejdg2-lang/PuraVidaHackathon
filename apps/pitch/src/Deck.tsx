import { useEffect, useRef, type ReactNode } from "react";
import { Deck, Slide, FlexBox, Box, fadeTransition } from "spectacle";
import gsap from "gsap";
import { Typography, Button } from "@mui/material";

function AnimatedTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" },
      );
    }
  }, []);
  return (
    <div ref={ref}>
      <Typography variant="h2">{children}</Typography>
    </div>
  );
}

function P({ children, sx }: { children: ReactNode; sx?: object }) {
  return (
    <Typography variant="body1" sx={{ display: "block", mb: 1.5, ...sx }}>
      {children}
    </Typography>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return (
    <Typography variant="subtitle2" color="secondary" sx={{ mb: 1 }}>
      {children}
    </Typography>
  );
}

function SlideShell({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return (
    <Slide backgroundColor="background.default">
      <FlexBox minHeight="100%" flexDirection="column" alignItems="flex-start" justifyContent="center" p={6}>
        {kicker ? <Kicker>{kicker}</Kicker> : null}
        <AnimatedTitle>{title}</AnimatedTitle>
        <Box sx={{ mt: 3, width: "100%" }}>{children}</Box>
      </FlexBox>
    </Slide>
  );
}

export function PitchDeck() {
  return (
    <Deck transition={fadeTransition}>
      {/* 1 · Portada */}
      <Slide backgroundColor="background.default">
        <FlexBox minHeight="100%" flexDirection="column" justifyContent="center" alignItems="center">
          <Typography variant="h1" sx={{ fontWeight: 700 }}>
            CORA
          </Typography>
          <Typography variant="h4" color="text.secondary" sx={{ mt: 1 }}>
            Humanitarian Platform
          </Typography>
          <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 3, textAlign: "center", maxWidth: 640 }}>
            Financiamiento transparente ante emergencias, con desembolsos verificables.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 6 }}>
            Equipo CORA · Hackathón Stellar 2026
          </Typography>
        </FlexBox>
      </Slide>

      {/* 2 · Problema */}
      <SlideShell title="El problema" kicker="Por qué es urgente">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1, borderLeft: "4px solid", borderColor: "primary.main" }}>
          <Typography variant="h5" color="secondary" sx={{ mb: 2 }}>
            No hay forma verificable de demostrar qué pasó con el dinero recaudado
          </Typography>
          <P>Las ONG recaudan fondos, pero no pueden probar que llegaron a una entrega real.</P>
          <P>La confianza del donante y el compliance dependen de promesas off-chain.</P>
          <P>
            <strong>El escrow es el medio; la evidencia es el producto.</strong>
          </P>
        </Box>
      </SlideShell>

      {/* 3 · Solución */}
      <SlideShell title="La solución" kicker="Nuestra propuesta única">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>
            <strong>Custodia verificable:</strong> fondos en escrow on-chain (Trustless Work / Stellar testnet).
          </P>
          <P>
            <strong>Evidencia con hash:</strong> imágenes/PDF vinculados a la solicitud.
          </P>
          <P>
            <strong>Aprobación multi-firmante independiente:</strong> ni solicitante ni revisor coinciden.
          </P>
          <P>
            <strong>Liberación on-chain:</strong> solo contra entrega evidenciada y aprobada.
          </P>
        </Box>
      </SlideShell>

      {/* 4 · Valor 10X */}
      <SlideShell title="Valor 10X" kicker="¿Por qué somos 10 veces mejores?">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>
            La mayoría de plataformas prueban la <em>recaudación</em>. CORA demuestra el{" "}
            <em>desembolso</em>: el dinero llega a un destinatario solo contra entrega evidenciada y aprobación independiente.
          </P>
          <FlexBox justifyContent="space-between" mt={3} flexDirection={["column", "row"]}>
            <Box sx={{ width: ["100%", "30%"], mb: [2, 0] }}>
              <Typography variant="h6" color="primary">Producto</Typography>
              <Typography variant="body2">Cadena trazable: custodia → evidencia → aprobación → liberación.</Typography>
            </Box>
            <Box sx={{ width: ["100%", "30%"], mb: [2, 0] }}>
              <Typography variant="h6" color="primary">Modelo</Typography>
              <Typography variant="body2">Monetización por fee parametrizado sobre raises/desembolsos.</Typography>
            </Box>
            <Box sx={{ width: ["100%", "30%"] }}>
              <Typography variant="h6" color="primary">Costo</Typography>
              <Typography variant="body2">Acceso de bajo costo para ONG; transparencia como valor.</Typography>
            </Box>
          </FlexBox>
        </Box>
      </SlideShell>

      {/* 5 · TAM */}
      <SlideShell title="Tamaño de mercado" kicker="Análisis bottom-up">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>
            <strong>TAM:</strong> ONG humanitarias en LATAM + donantes del financiamiento de emergencias.
          </P>
          <P>
            <strong>SAM:</strong> organizaciones que operan con rails Stellar/stablecoin (USDC).
          </P>
          <P>
            <strong>SOM:</strong> primer corredor piloto (1 tipo de desastre, 1 red de ONG).
          </P>
        </Box>
      </SlideShell>

      {/* 6 · Competencia */}
      <SlideShell title="Competencia" kicker="Análisis competitivo">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Ventaja clave: demostrar el desembolso con evidencia, no solo la recaudación.
          </Typography>
          <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
            <Box component="thead">
              <Box component="tr">
                {["Beneficio", "Nosotros", "Crowdfunding", "SDP/rails"].map((h) => (
                  <Box component="th" key={h} sx={{ border: "1px solid", borderColor: "divider", p: 1, bgcolor: "primary.main", color: "primary.contrastText" }}>
                    {h}
                  </Box>
                ))}
              </Box>
            </Box>
            <Box component="tbody">
              {[
                ["Desembolso con evidencia", "100%", "20%", "40%"],
                ["Custodia on-chain", "Sí", "No", "Sí"],
                ["Aprobación multi-firmante", "Sí", "No", "No"],
              ].map((row, i) => (
                <Box component="tr" key={i}>
                  {row.map((cell, j) => (
                    <Box
                      component="td"
                      key={j}
                      sx={{
                        border: "1px solid",
                        borderColor: "divider",
                        p: 1,
                        bgcolor: j === 1 ? "secondary.main" : "transparent",
                        color: j === 1 ? "secondary.contrastText" : "inherit",
                        fontWeight: j === 0 ? 600 : 400,
                      }}
                    >
                      {cell}
                    </Box>
                  ))}
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </SlideShell>

      {/* 7 · GTM */}
      <SlideShell title="Estrategia de mercado" kicker="Go-to-market">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <Typography variant="h6" color="secondary" sx={{ mb: 1 }}>Segmentos</Typography>
          <P>1. ONG verificadas (primera adopción).</P>
          <P>2. Donantes (particulares y corporativos).</P>
          <P>3. Proveedores locales (pago por entregas).</P>
          <Typography variant="h6" color="secondary" sx={{ mt: 2, mb: 1 }}>Canales</Typography>
          <P>Ecosistema Stellar/hackathón · red humanitaria · SCF Build Award.</P>
        </Box>
      </SlideShell>

      {/* 8 · Demo/Producto */}
      <SlideShell title="Demo del producto" kicker="Casos de uso">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>
            <strong>Operador de ONG:</strong> registra evidencia de entrega (imágenes/PDF con hash) → auditoría y confianza.
          </P>
          <P>
            <strong>Donante:</strong> ve el estado hasta la entrega y el desembolso on-chain.
          </P>
          <P>
            <strong>Proveedor:</strong> earmark a proveedor aprobado; pago garantizado contra fulfillment.
          </P>
        </Box>
      </SlideShell>

      {/* 9 · Financieros */}
      <SlideShell title="Proyecciones financieras" kicker="Nivel de confianza: fase hackathón">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>
            <strong>Ingresos:</strong> comisión sobre desembolsos (fee % parametrizado).
          </P>
          <P>
            <strong>Margen:</strong> dependiente de infraestructura Stellar low-cost.
          </P>
          <P>
            <strong>Supuestos:</strong> adopción a validar con pilotos; retención alta si se vuelve workflow crítico.
          </P>
        </Box>
      </SlideShell>

      {/* 10 · Objetivo (hackathón) */}
      <SlideShell title="Objetivo (Hackathón)" kicker="No pedimos inversión; demostramos la tesis">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>
            Demostrar el diferenciador: <strong>desembolso con evidencia</strong>.
          </P>
          <P>
            Siguiente paso: <strong>SCF Build Award</strong> para continuar el desarrollo.
          </P>
          <P>
            Hitos: demo funcional en testnet → Build Award → v2 (SDP/contrato propio/onboarding).
          </P>
        </Box>
      </SlideShell>

      {/* 11 · Tracción */}
      <SlideShell title="Tracción" kicker="Evidencia">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>Demo funcional del flujo completo de custodia/desembolso en testnet.</P>
          <P>Monorepo de 4 capas (cliente/proxy/backend/on-chain) verificado con CI verde.</P>
          <P>Métricas de impacto y fee parametrizado implementados.</P>
        </Box>
      </SlideShell>

      {/* 12 · Equipo */}
      <SlideShell title="Equipo" kicker="Hackathón Stellar 2026">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <FlexBox flexDirection={["column", "row"]} flexWrap="wrap">
            {[
              "Angie Alpízar Porras",
              "Elian Camilo Fajardo Gutierrez",
              "Daniel Emil Elizondo",
              "María del Mar Díaz Ruiz",
              "Andrés Peña Castillo",
            ].map((name) => (
              <Box key={name} sx={{ width: ["100%", "33%"], p: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{name}</Typography>
                <Typography variant="caption" color="text.secondary">Equipo CORA</Typography>
              </Box>
            ))}
          </FlexBox>
        </Box>
      </SlideShell>

      {/* 13 · Visión */}
      <SlideShell title="Visión" kicker="1º al 3er año">
        <Box sx={{ bgcolor: "background.paper", p: 4, borderRadius: 1 }}>
          <P>
            <strong>Workflow · Regulatory · Data · Network</strong> — moats sostenibles.
          </P>
          <P>
            Expansión a más corredores y tipos de desastre; SDP y contrato Soroban propio en v2.
          </P>
          <P sx={{ fontStyle: "italic" }}>
            Que cada aporte humanitario llegue a una entrega evidenciada y verificable.
          </P>
        </Box>
      </SlideShell>

      {/* 14 · Gracias */}
      <Slide backgroundColor="background.default">
        <FlexBox minHeight="100%" flexDirection="column" justifyContent="center" alignItems="center">
          <Typography variant="h2">¿Preguntas?</Typography>
          <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 3 }}>
            Equipo CORA · Hackathón Stellar 2026
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            María del Mar Díaz Ruiz — maria.diaz.ruiz@est.una.ac.cr
          </Typography>
          <Button variant="contained" color="primary" sx={{ mt: 4 }} href="https://github.com/ilovejdg2-lang/PuraVidaHackathon" target="_blank" rel="noreferrer">
            Ver código
          </Button>
        </FlexBox>
      </Slide>
    </Deck>
  );
}
