import { EventList } from "@/components/event-list";
import { SiteFrame } from "@/components/site-frame";

export default function SingleSourcePage() {
  return (
    <SiteFrame>
      <EventList scope="single" />
    </SiteFrame>
  );
}
