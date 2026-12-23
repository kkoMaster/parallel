import { Suspense } from "react";
import { LoadingBlock } from "@/components/reader-state";
import { SiteFrame } from "@/components/site-frame";
import { SourceList } from "@/components/source-list";
import { isEventList } from "@/lib/reader-client";
import { loadReaderJson } from "@/lib/load-reader";

export default function SourcesPage() {
  return (
    <SiteFrame>
      <Suspense fallback={<LoadingBlock label="正在讀取" />}>
        <SourcesBody />
      </Suspense>
    </SiteFrame>
  );
}

async function SourcesBody() {
  const payload = await loadReaderJson("/v1/events");
  const initialData = isEventList(payload) ? payload : undefined;
  return <SourceList initialData={initialData} />;
}
