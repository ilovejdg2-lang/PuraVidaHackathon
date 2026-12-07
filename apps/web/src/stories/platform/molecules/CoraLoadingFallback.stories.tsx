import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { CoraLoadingFallback } from '../../../platform/molecules/CoraLoading';

const meta: Meta = {
  title: 'Platform/Molecules/CoraLoadingFallback',
  component: CoraLoadingFallback,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    message: 'Consultando tu cuenta…',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {};
