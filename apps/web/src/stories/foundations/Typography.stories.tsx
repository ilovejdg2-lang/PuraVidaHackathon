import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { brandedTheme } from '../../theme/brandedTheme';

/**
 * Specimen de la escala tipográfica CORA.
 *
 * Headings (h1–h6) resuelven a `--font-anton` (Anton); body/button a
 * `--font-inter` (Inter). Los valores salen de `brandedTheme` (SSOT), por lo
 * que cada nivel muestra su texto de ejemplo y la fuente real aplicada.
 */

type VariantKey =
  | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  | 'body1'
  | 'button';

interface Specimen {
  level: VariantKey;
  text: string;
  font: 'Anton' | 'Inter';
}

const SPECIMENS: Specimen[] = [
  { level: 'h1', font: 'Anton', text: 'La solidaridad transforma comunidades' },
  { level: 'h2', font: 'Anton', text: 'Construyendo juntos un mejor mañana' },
  { level: 'h3', font: 'Anton', text: '¿Cómo funciona una campaña?' },
  { level: 'h4', font: 'Anton', text: 'Misiones y objetivos claros' },
  { level: 'h5', font: 'Anton', text: 'Últimas actualizaciones' },
  { level: 'h6', font: 'Anton', text: 'Nota al pie del documento' },
  {
    level: 'body1',
    font: 'Inter',
    text: 'CORA conecta a personas que necesitan apoyo con quienes quieren aportar, de forma transparente y confiable.',
  },
  { level: 'button', font: 'Inter', text: 'Aportar ahora' },
];

const meta: Meta = {
  title: 'Platform/Foundations/Typography',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Scale: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {SPECIMENS.map(({ level, text, font }) => {
        const variant = brandedTheme.typography[level];
        if (!variant) return null;
        return (
          <div key={level} style={{ borderBottom: '1px dashed var(--mui-palette-divider)', paddingBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, opacity: 0.6 }}>
              <span>{level}</span>
              <span>
                {font} · {variant.fontWeight ?? 400}
              </span>
            </div>
            <div
              data-testid="type-sample"
              style={{
                fontFamily: variant.fontFamily as string,
                fontSize: variant.fontSize as string | number | undefined,
                fontWeight: variant.fontWeight as string | number | undefined,
              }}
            >
              {text}
            </div>
          </div>
        );
      })}
    </div>
  ),
  // Verifica que cada nivel del specimen está presente.
  play: async ({ canvas }) => {
    const samples = await canvas.findAllByTestId('type-sample');
    expect(samples.length).toBe(SPECIMENS.length);
  },
};
