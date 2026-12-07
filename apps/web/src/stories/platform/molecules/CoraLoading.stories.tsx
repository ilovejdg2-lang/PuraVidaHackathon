import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { CoraLoading } from '../../../platform/molecules/CoraLoading';

const meta: Meta = {
  title: 'Platform/Molecules/CoraLoading',
  component: CoraLoading,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  args: {
    message: 'Buscando campañas…',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const assertStatusLive: Story['play'] = async ({ canvas }) => {
  const status = canvas.getByRole('status');
  expect(status).toBeTruthy();
  expect(status.getAttribute('aria-live')).toBe('polite');
};

export const Inline: Story = {
  args: { size: 'inline' },
  play: assertStatusLive,
};

export const Page: Story = {
  args: { size: 'page' },
  play: assertStatusLive,
};
