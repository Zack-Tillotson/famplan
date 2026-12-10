import { Suspense } from "react";
import { EditEventView } from "./EditEventView";

export default function EditEventPage() {
  return (
    <Suspense fallback={null}>
      <EditEventView />
    </Suspense>
  );
}
