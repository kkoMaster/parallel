import { Suspense } from "react";
import { EventDetail } from "@/components/event-detail";
import { DetailFallback } from "@/components/reader-state";
import { SiteFrame } from "@/components/site-frame";
import { isEventDetail } from "@/lib/reader-client";
import { loadReaderJson } from "@/lib/load-reader";

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <SiteFrame>
      <Suspense fallback={<DetailFallback />}>
        <EventBody params={params} />
      </Suspense>
    </SiteFrame>
  );
}

async function EventBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await loadReaderJson(`/v1/events/${encodeURIComponent(id)}`);
  const initialData = isEventDetail(payload) ? payload : undefined;
  return <EventDetail initialData={initialData} />;
}
