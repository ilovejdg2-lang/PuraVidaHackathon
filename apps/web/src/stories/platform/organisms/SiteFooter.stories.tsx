import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SiteFooter } from '../../../platform/organisms/SiteFooter';

const meta: Meta = {
  title: 'Platform/Organisms/SiteFooter',
  component: SiteFooter,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {};
