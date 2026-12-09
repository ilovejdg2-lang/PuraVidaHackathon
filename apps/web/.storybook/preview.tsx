import { definePreview } from '@storybook/nextjs-vite';
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { Anton, Inter } from 'next/font/google';
import { brandedTheme } from '../src/theme/brandedTheme';

// Las fondos CORA se cargan igual que en `app/layout.tsx` vía `next/font/google`.
// Storybook no ejecuta el layout; re-creamos aquí las mismas variables
// (`--font-anton`, `--font-inter`) generadas por next/font para que
// `brandedTheme` (var(--font-*)) resuelva a las fuentes reales. Así no hay
// familias de fuente hardcodeadas en el preview: vienen de la misma fuente.
const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-anton',
});

const inter = Inter({
  weight: ['400', '600'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  decorators: [
    // Envuelve el canvas: expone las variables de fuente (next/font) y fija la
    // fuente base Inter para que todo texto sin font-family explícito (p.ej. las
    // labels de Colors) herede Inter y no caiga al serif por defecto.
    (Story) => (
      <ThemeProvider theme={brandedTheme}>
        <CssBaseline />
        <div
          className={`${anton.variable} ${inter.variable}`}
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          <Story />
        </div>
      </ThemeProvider>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
});
