import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { brandedTheme } from '../../theme/brandedTheme';

const RADII = [0, 2, 4, 8, 12, 999];

const meta: Meta = {
  title: 'Platform/Foundations/Radius',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Radii: Story = {
  render: () => {
    const base = Number(brandedTheme.shape.borderRadius ?? 0);
    return (
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        {RADII.map((r) => (
          <div key={r} style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 72,
                height: 72,
                backgroundColor: brandedTheme.palette.secondary.main,
                borderRadius: r > 200 ? 9999 : (base + r) || 0,
              }}
            />
            <div style={{ fontSize: 12, marginTop: 4, opacity: 0.7 }}>
              {r > 200 ? 'full' : `${base + r}px`}
            </div>
          </div>
        ))}
      </div>
    );
  },
  play: async () => {
    // CORA usa esquinas cuadradas: el borderRadius base del tema debe ser 0.
    await expect(Number(brandedTheme.shape.borderRadius)).toBe(0);
  },
};
