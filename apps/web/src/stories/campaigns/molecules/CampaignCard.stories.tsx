import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { buildCampaignProgress, type CampaignSummary } from '@humanitarian-platform/shared';
import { CampaignCard } from '../../../campaigns/molecules/CampaignCard';
import { statusLabel } from '../../../campaigns/labels';

function makeCampaign(overrides: Partial<CampaignSummary> = {}): CampaignSummary {
  const base = {
    id: 'camp-f4b7e6',
    name: 'Inundaciones en el Pacífico Sur',
    organizationId: 'org-cruz-roja',
    organizationName: 'Cruz Roja Costarricense',
    location: 'Puntarenas',
    countryCode: 'CR' as const,
    subdivisionCode: 'CR-P',
    subdivisionLabel: 'Puntarenas',
    helperCountries: ['CR', 'MX'],
    helperSubdivisions: [],
    latitude: 9.976,
    longitude: -84.835,
    emergencySummary: 'Evacuación y asistencia a 120 familias afectadas por la crecida del río.',
    status: 'active' as const,
    escrowStatus: 'ready' as const,
    goalAmount: '25000',
    raisedConfirmed: '12500',
    assetCode: 'USDC' as const,
    acceptsDonations: true,
    donationBlockReason: null,
    updatedAt: '2026-12-05T14:30:00Z',
  } satisfies Omit<CampaignSummary, 'progress'>;
  const merged = { ...base, ...overrides };
  return {
    ...merged,
    progress: buildCampaignProgress(merged.raisedConfirmed, merged.goalAmount),
  };
}

const enProgreso = makeCampaign({
  status: 'active',
  raisedConfirmed: '12500',
  goalAmount: '25000',
});

const financiada = makeCampaign({
  status: 'active',
  raisedConfirmed: '26000',
  goalAmount: '25000',
});

const recaudada = makeCampaign({
  status: 'closed',
  raisedConfirmed: '25000',
  goalAmount: '25000',
});

const meta: Meta = {
  title: 'Campaigns/Molecules/CampaignCard',
  component: CampaignCard,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    campaign: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const EnProgreso: Story = {
  args: { campaign: enProgreso },
  play: async ({ canvas }) => {
    expect(canvas.getByText(statusLabel('active'))).toBeTruthy();
    expect(canvas.getByText('50%')).toBeTruthy();
    expect(canvas.getByRole('progressbar')).toBeTruthy();
  },
};

export const Financiada: Story = {
  args: { campaign: financiada },
  play: async ({ canvas }) => {
    expect(canvas.getByText(statusLabel('active'))).toBeTruthy();
    expect(canvas.getByRole('progressbar')).toBeTruthy();
  },
};

export const Recaudada: Story = {
  args: { campaign: recaudada },
  play: async ({ canvas }) => {
    expect(canvas.getByText(statusLabel('closed'))).toBeTruthy();
    expect(canvas.getByRole('progressbar')).toBeTruthy();
  },
};
