import { Box, Button } from "@mui/material";
import Link from "next/link";
import { birdQuietSx } from "../home/landingMotion";

/** Landing footer from frame 5:14. Other routes keep their current layout. */
export function SiteFooter() {
  return (
    <Box
      component="footer"
      sx={{
        bgcolor: "text.primary",
        color: "background.paper",
        px: { xs: 2, lg: "58px" },
        py: { xs: 5, lg: 7 },
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 3,
        }}
      >
        <Box sx={{ maxWidth: 510 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 2 }}>
            <Box
              component="img"
              src="/brand/hummingbird-orange.svg"
              alt=""
              width={58}
              height={40}
              sx={{ display: "block", width: 58, height: 40, objectFit: "contain", ...birdQuietSx }}
            />
            <Box
              component="span"
              sx={{
                fontFamily: "var(--font-anton), Anton, sans-serif",
                fontSize: { xs: 36, sm: 41 },
                lineHeight: 1,
              }}
            >
              CORA
            </Box>
          </Box>
          <Box component="p" sx={{ m: 0, fontSize: 16, lineHeight: 1.45 }}>
            Conocé el uso de los fondos y las evidencias publicadas.
          </Box>
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
          <Button
            component={Link}
            href="/transparencia"
            variant="outlined"
            sx={{
              minHeight: 49,
              minWidth: { sm: 213 },
              px: 2,
              bgcolor: "background.paper",
              color: "text.primary",
              borderColor: "text.primary",
              "&:hover": { bgcolor: "background.default", borderColor: "text.primary" },
            }}
          >
            Ver transparencia&nbsp;&nbsp;→
          </Button>
          <Button
            component={Link}
            href="/cuenta"
            variant="contained"
            color="primary"
            sx={{ minHeight: 49, minWidth: { sm: 224 }, px: 2 }}
          >
            Ingresar&nbsp;&nbsp;→
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
