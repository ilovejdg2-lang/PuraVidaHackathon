import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { brandedTheme } from '../../theme/brandedTheme';

const STEPS = [0, 1, 2, 3, 4, 6, 8];

const meta: Meta = {
  title: 'Platform/Foundations/Spacing',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Scale: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {STEPS.map((n) => {
        const px = n === 0 ? 2 : (parseFloat(String(brandedTheme.spacing(n))) || 0);
        return (
          <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 48, fontSize: 12, opacity: 0.6 }}>{n}</div>
            <div style={{ width: px, height: 24, backgroundColor: brandedTheme.palette.primary.main }} />
            <div style={{ fontSize: 12, opacity: 0.6 }}>{px}px</div>
          </div>
        );
      })}
    </div>
  ),
};
