import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { Membership } from '@humanitarian-platform/shared';
import { EmergencyInfoFields, type EmergencyInfoFieldsProps } from '../../../campaigns/molecules/EmergencyInfoFields';
import { empty } from '../../../campaigns/organisms/CampaignForm/types';

const membership: Membership = {
  organizationId: 'org-cruz-roja',
  kind: 'ngo',
  role: 'operator',
  capabilities: ['manageCampaign'],
};

const meta: Meta<EmergencyInfoFieldsProps> = {
  title: 'Campaigns/Molecules/EmergencyInfoFields',
  component: EmergencyInfoFields,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  args: {
    values: { ...empty, organizationId: 'org-cruz-roja' },
    errors: {},
    organizationNames: { 'org-cruz-roja': 'Cruz Roja Costarricense' },
    manageable: [membership],
    requireOrg: true,
    onChange: () => {
      /* story mock */
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Nuevo: Story = {};

export const ConErrores: Story = {
  args: {
    values: { ...empty },
    errors: { name: 'El nombre es obligatorio.' },
    onChange: () => {
      /* story mock */
    },
  },
};
