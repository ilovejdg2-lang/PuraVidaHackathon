"use client";

import dynamic from "next/dynamic";
const DonationFlow = dynamic(() => import("./DonationFlow"), { ssr: false });

export default function DonationView({ campaignId }: { campaignId: string }) {
  return <DonationFlow campaignId={campaignId} />;
}
