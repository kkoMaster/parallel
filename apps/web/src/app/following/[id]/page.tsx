import { Suspense } from "react";
import { FollowingDetail } from "@/components/following-detail";
import { DetailFallback } from "@/components/reader-state";
import { SiteFrame } from "@/components/site-frame";

export default function FollowingDetailPage() {
  return (
    <SiteFrame>
      <Suspense fallback={<DetailFallback />}>
        <FollowingDetail />
      </Suspense>
    </SiteFrame>
  );
}
