import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Logo } from '../../../platform/atoms/Logo';

const meta: Meta = {
  title: 'Platform/Atoms/Logo',
  component: Logo,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { birdWidth: 48, textFontSize: 33 },
};

export const Small: Story = {
  args: { birdWidth: 32, textFontSize: 24 },
};

export const Boot: Story = {
  args: { birdWidth: 148, textFontSize: 52 },
};
