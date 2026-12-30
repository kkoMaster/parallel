import { Suspense } from "react";
import { EventList } from "@/components/event-list";
import { LoadingBlock } from "@/components/reader-state";
import { SiteFrame } from "@/components/site-frame";
import { isEventList } from "@/lib/reader-client";
import { loadReaderJson } from "@/lib/load-reader";

export default function SingleSourcePage() {
  return (
    <SiteFrame>
      <Suspense fallback={<LoadingBlock label="正在讀取" />}>
        <SingleEvents />
      </Suspense>
    </SiteFrame>
  );
}

async function SingleEvents() {
  const payload = await loadReaderJson("/v1/events?scope=single");
  const initialData = isEventList(payload) ? payload : undefined;
  return <EventList scope="single" initialData={initialData} />;
}
