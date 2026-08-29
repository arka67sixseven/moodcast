import type { Metadata } from "next";
import { Archive } from "@/components/archive/Archive";
import { CheckInModal } from "@/components/checkin/CheckInModal";

export const metadata: Metadata = {
  title: "Archive",
};

export default function ArchivePage() {
  return (
    <>
      <Archive />
      <CheckInModal />
    </>
  );
}