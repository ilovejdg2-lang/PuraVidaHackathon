import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { ActorProfile } from '@humanitarian-platform/shared';
import { CampaignForm } from '../../../campaigns/organisms/CampaignForm';

const profile: ActorProfile = {
  id: 'prof-cora-1',
  platformAdmin: false,
  canDonate: true,
  phone: null,
  addressCity: null,
  countryCode: 'CR',
  geoPrefs: {
    notifyEnabled: false,
    notifyEmail: null,
    notifyCountries: [],
    notifySubdivisions: [],
  },
  memberships: [
    {
      organizationId: 'org-cruz-roja',
      kind: 'ngo',
      role: 'operator',
      capabilities: ['manageCampaign'],
    },
  ],
  wallets: [],
};

const meta: Meta = {
  title: 'Campaigns/Organisms/CampaignForm',
  component: CampaignForm,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  args: {
    profile,
    submitLabel: 'Publicar campaña',
    onSubmit: async () => {
      /* story mock */
    },
  },
  argTypes: {
    profile: { control: false },
    onSubmit: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Crear: Story = {};

export const Editar: Story = {
  args: {
    profile,
    submitLabel: 'Guardar cambios',
  },
};
