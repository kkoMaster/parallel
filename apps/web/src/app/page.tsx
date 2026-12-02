import { EventList } from "@/components/event-list";
import { SiteFrame } from "@/components/site-frame";

export default function Home() {
  return (
    <SiteFrame>
      <EventList />
    </SiteFrame>
  );
}
