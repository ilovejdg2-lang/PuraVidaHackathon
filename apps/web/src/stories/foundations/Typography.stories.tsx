import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { brandedTheme } from '../../theme/brandedTheme';

const LEVELS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body1', 'button'] as const;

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {LEVELS.map((level) => {
        const variant = brandedTheme.typography[level];
        return (
          <div key={level} style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <div style={{ width: 80, fontSize: 12, opacity: 0.6 }}>{level}</div>
            <div
              style={{
                fontFamily: variant.fontFamily,
                fontSize: typeof variant.fontSize === 'number' ? variant.fontSize : undefined,
                fontWeight: typeof variant.fontWeight === 'number' ? variant.fontWeight : undefined,
              }}
            >
              CORA design tokens — Anton e Inter
            </div>
          </div>
        );
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    // Hay un nivel por cada entrada de LEVELS.
    const texts = await canvas.findAllByText(/CORA design tokens/);
    expect(texts.length).toBe(LEVELS.length);
    // La familia de fuente base debe ser la de Inter (desde el tema).
    await expect(brandedTheme.typography.fontFamily).toContain('Inter');
  },
};
