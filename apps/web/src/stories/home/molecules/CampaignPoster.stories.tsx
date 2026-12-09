import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { buildCampaignProgress, type CampaignSummary } from '@humanitarian-platform/shared';
import { CampaignPoster, CARD_BANDS } from '../../../home/molecules/CampaignPoster';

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

const campaign = makeCampaign();

const meta: Meta<typeof CampaignPoster> = {
  title: 'Home/Molecules/CampaignPoster',
  component: CampaignPoster,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  args: {
    campaign,
    band: CARD_BANDS[0] ?? 'primary.main',
  },
  argTypes: {
    campaign: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const EnProgreso: Story = {};

export const ConOtraBanda: Story = {
  args: {
    band: CARD_BANDS[1] ?? 'primary.main',
  },
};
