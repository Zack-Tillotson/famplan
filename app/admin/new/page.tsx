"use client";

import { useRouter } from "next/navigation";
import Typography from "@mui/material/Typography";
import { useAuth } from "@/lib/auth/AuthProvider";
import { createEvent } from "@/lib/db/events";
import { EventForm } from "@/components/EventForm";
import { track } from "@/lib/analytics";
import { CenteredMessage, PageFrame } from "@/components/EventPageFrame";
import { Block } from "@/theme/Block";

export default function NewEventPage() {
  const router = useRouter();
  const { authReady, isAdmin, adminLoaded } = useAuth();

  if (!authReady || !adminLoaded) return <PageFrame><Typography role="status">Loading…</Typography></PageFrame>;
  if (!isAdmin) {
    return <CenteredMessage title="Only the organizer can create events" body="Ask the organizer to set up the event." actionHref="/admin/" actionLabel="Back" />;
  }

  return (
    <PageFrame>
      <Block tone="primary">
        <Typography variant="h2" component="h1" sx={{ color: "inherit" }}>
          New event
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          You&apos;ll get a link to share once it&apos;s saved.
        </Typography>
      </Block>
      <Block tone="paper" sx={{ boxShadow: "none" }}>
        <EventForm
          submitLabel="Create event"
          onSubmit={async (values, cover) => {
            // createEvent only takes a new cover file; "keep" and "remove" have no meaning here.
            const file = cover.kind === "replace" ? cover.file : null;
            const id = await createEvent(values, file);
            track.eventCreated(values.theme, Boolean(file));
            router.push(`/e/?id=${id}`);
          }}
        />
      </Block>
    </PageFrame>
  );
}
