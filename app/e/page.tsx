import { Suspense } from "react";
import { EventView } from "./EventView";

// Event page (ARCHITECTURE 2.3): the event ID is read from ?id= on the client.
export default function EventPage() {
  return (
    <Suspense fallback={null}>
      <EventView />
    </Suspense>
  );
}
