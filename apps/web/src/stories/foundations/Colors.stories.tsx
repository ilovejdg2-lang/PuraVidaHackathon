import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { brandedTheme } from '../../theme/brandedTheme';

/**
 * Story de Foundations para la paleta CORA.
 *
 * Los valores se resuelven en runtime desde `brandedTheme` (que a su vez viene
 * del SSOT `tokens/tokens.json` vía `pnpm tokens:build`). Aquí NO hay hex
 * hardcodeados: si el token cambia, la story lo refleja sola.
 */

// Slots semánticos que se muestran como swatches. Se leen del tema en runtime.
const SLOTS: Array<{ label: string; color: string }> = [
  { label: 'primary.main', color: brandedTheme.palette.primary.main },
  { label: 'secondary.main', color: brandedTheme.palette.secondary.main },
  { label: 'background.default', color: brandedTheme.palette.background.default },
  { label: 'background.paper', color: brandedTheme.palette.background.paper },
  { label: 'text.primary', color: brandedTheme.palette.text.primary },
  { label: 'text.secondary', color: brandedTheme.palette.text.secondary },
  { label: 'divider', color: brandedTheme.palette.divider },
  { label: 'error.main', color: brandedTheme.palette.error.main },
  { label: 'common.black', color: brandedTheme.palette.common.black },
  { label: 'common.white', color: brandedTheme.palette.common.white },
];

const meta: Meta = {
  title: 'Platform/Foundations/Colors',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Core: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
      {SLOTS.map(({ label, color }) => (
        <div key={label} data-testid="swatch" style={{ border: '1px solid var(--mui-palette-divider)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ height: 72, backgroundColor: color }} />
          <div style={{ padding: '8px 12px' }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>{color}</div>
          </div>
        </div>
      ))}
    </div>
  ),
  // Play function: verifica que todos los swatches se renderizan desde el tema
  // (uno por slot semántico), sin depender del formato de color resuelto.
  play: async ({ canvas }) => {
    const cards = await canvas.findAllByTestId('swatch');
    expect(cards.length).toBe(SLOTS.length);
  },
};
