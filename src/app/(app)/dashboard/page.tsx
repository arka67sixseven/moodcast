import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { CheckInModal } from "@/components/checkin/CheckInModal";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <>
      <Dashboard />
      <CheckInModal />
    </>
  );
}