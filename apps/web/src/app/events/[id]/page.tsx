import { Suspense } from "react";
import { EventDetail } from "@/components/event-detail";
import { DetailFallback } from "@/components/reader-state";
import { SiteFrame } from "@/components/site-frame";

export default function EventPage() {
  return (
    <SiteFrame>
      <Suspense fallback={<DetailFallback />}>
        <EventDetail />
      </Suspense>
    </SiteFrame>
  );
}
