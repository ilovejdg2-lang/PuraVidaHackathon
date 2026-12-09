import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HomeLanding } from '../../../home/organisms/HomeLanding';

const meta: Meta = {
  title: 'Home/Organisms/HomeLanding',
  component: HomeLanding,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {};
