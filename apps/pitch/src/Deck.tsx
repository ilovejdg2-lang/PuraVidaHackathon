import { useEffect, useRef } from "react";
import { Deck, Slide, FlexBox, Box, fadeTransition } from "spectacle";
import gsap from "gsap";
import { Button, Typography } from "@mui/material";

function AnimatedTitle({ text }: { text: string }) {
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
      <Typography variant="h3">{text}</Typography>
    </div>
  );
}

export function PitchDeck() {
  return (
    <Deck transition={fadeTransition}>
      <Slide backgroundColor="background.default">
        <FlexBox minHeight="100%" flexDirection="column">
          <AnimatedTitle text="CORA — Humanitarian Platform" />
          <Typography variant="subtitle1" color="text.secondary">
            Financiamiento transparente ante emergencias
          </Typography>
          <Button variant="contained" color="primary" sx={{ mt: 3 }}>
            Empieza
          </Button>
        </FlexBox>
      </Slide>

      <Slide backgroundColor="background.default">
        <FlexBox minHeight="100%" flexDirection="column" alignItems="flex-start">
          <Typography variant="h5" color="secondary">
            Problema
          </Typography>
          <Box sx={{ bgcolor: "background.paper", p: 3, borderRadius: 1, mt: 2 }}>
            <Typography variant="body1">
              No hay forma verificable de demostrar qué pasó con el dinero recaudado.
            </Typography>
          </Box>
        </FlexBox>
      </Slide>

      <Slide backgroundColor="background.default">
        <FlexBox minHeight="100%" flexDirection="column">
          <Typography variant="h5" color="primary">
            La solución
          </Typography>
          <Typography variant="body1" sx={{ mt: 2 }}>
            Desembolso con evidencia, on-chain y verificable.
          </Typography>
        </FlexBox>
      </Slide>
    </Deck>
  );
}
