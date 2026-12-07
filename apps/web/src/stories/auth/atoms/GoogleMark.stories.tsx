import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { GoogleMark } from '../../../auth/atoms/GoogleMark';

const meta: Meta = {
  title: 'Auth/Atoms/GoogleMark',
  component: GoogleMark,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {};
