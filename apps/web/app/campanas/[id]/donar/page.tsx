import { Suspense } from "react";
import DonationView from "./DonationView";

async function CampaignDonation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DonationView campaignId={id} />;
}

export default function DonationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p>Cargando donativo…</p>}>
      <CampaignDonation params={params} />
    </Suspense>
  );
}
