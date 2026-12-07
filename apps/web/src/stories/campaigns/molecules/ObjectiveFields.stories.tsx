import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ObjectiveFields, type ObjectiveFieldsProps } from '../../../campaigns/molecules/ObjectiveFields';
import { empty } from '../../../campaigns/organisms/CampaignForm/types';

const meta: Meta<ObjectiveFieldsProps> = {
  title: 'Campaigns/Molecules/ObjectiveFields',
  component: ObjectiveFields,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  args: {
    values: { ...empty, goalAmount: '25000' },
    errors: {},
    onChange: () => {
      /* story mock */
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Completo: Story = {};

export const ConErrores: Story = {
  args: {
    errors: { goalAmount: 'Indicá la meta.' },
    onChange: () => {
      /* story mock */
    },
  },
};
