import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { NavLink } from '../../../platform/atoms/NavLink';

const meta: Meta = {
  title: 'Platform/Atoms/NavLink',
  component: NavLink,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Inactive: Story = {
  args: { href: '/mapa', label: 'Mapa', active: false },
};

export const Active: Story = {
  args: { href: '/mapa', label: 'Mapa', active: true },
};
