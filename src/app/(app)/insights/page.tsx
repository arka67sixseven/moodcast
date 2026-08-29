import type { Metadata } from "next";
import { Insights } from "@/components/insights/Insights";
import { CheckInModal } from "@/components/checkin/CheckInModal";

export const metadata: Metadata = {
  title: "Insights",
};

export default function InsightsPage() {
  return (
    <>
      <Insights />
      <CheckInModal />
    </>
  );
}