import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Hero } from '../../../home/organisms/Hero';

const meta: Meta = {
  title: 'Home/Organisms/Hero',
  component: Hero,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {};
