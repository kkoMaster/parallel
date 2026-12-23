import { Suspense } from "react";
import { EventList } from "@/components/event-list";
import { LoadingBlock } from "@/components/reader-state";
import { SiteFrame } from "@/components/site-frame";
import { isEventList } from "@/lib/reader-client";
import { loadReaderJson } from "@/lib/load-reader";

export default function Home() {
  return (
    <SiteFrame>
      <Suspense fallback={<LoadingBlock label="正在讀取" />}>
        <HomeEvents />
      </Suspense>
    </SiteFrame>
  );
}

async function HomeEvents() {
  const payload = await loadReaderJson("/v1/events");
  const initialData = isEventList(payload) ? payload : undefined;
  return <EventList initialData={initialData} />;
}
