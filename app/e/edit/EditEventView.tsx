"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Typography from "@mui/material/Typography";
import { useAuth } from "@/lib/auth/AuthProvider";
import { updateEvent } from "@/lib/db/events";
import { useDbValue } from "@/lib/hooks/useDbValue";
import { epochMsToDenverInputs } from "@/lib/time";
import type { EventFormValues } from "@/lib/schemas";
import type { EventDetails } from "@/lib/types";
import { EventForm } from "@/components/EventForm";
import { track } from "@/lib/analytics";
import { CenteredMessage, PageFrame } from "@/components/EventPageFrame";
import { Block } from "@/theme/Block";
import { useApplyEventTheme } from "@/theme/EventThemeProvider";
import { DEFAULT_THEME_ID } from "@/theme/eventThemes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function EditEventView() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const validId = UUID.test(id);
  const { authReady, isAdmin, adminLoaded } = useAuth();
  const { data: details, loading } = useDbValue<EventDetails>(
    validId && isAdmin ? `events/${id}/details` : null,
    authReady && validId && isAdmin,
  );
  useApplyEventTheme(details?.theme);

  if (!validId) return <CenteredMessage title="We couldn't find that event" body="Check the link you were given." />;
  if (!authReady || !adminLoaded) return <PageFrame><Typography role="status">Loading…</Typography></PageFrame>;
  if (!isAdmin) {
    return <CenteredMessage title="Only the organizer can edit this event" body="Ask the organizer to make the changes." actionHref={`/e/?id=${id}`} actionLabel="Back to the event" />;
  }
  if (loading) return <PageFrame><Typography role="status">Loading…</Typography></PageFrame>;
  if (!details) return <CenteredMessage title="We couldn't find that event" body="Check the link you were given." />;

  const { date, time } = epochMsToDenverInputs(details.startsAt);
  const initial: EventFormValues = {
    title: details.title,
    date,
    time,
    location: details.location,
    description: details.description ?? "",
    theme: details.theme ?? DEFAULT_THEME_ID,
  };

  return (
    <PageFrame>
      <Block tone="charcoal">
        <Typography variant="h2" component="h1" sx={{ color: "inherit" }}>
          Edit event
        </Typography>
      </Block>
      <Block tone="paper" sx={{ boxShadow: "none" }}>
        <EventForm
          initial={initial}
          currentCoverUrl={details.cover?.url ?? null}
          submitLabel="Save changes"
          onSubmit={async (values, cover) => {
            await updateEvent(id, values, cover);
            track.eventEdited(values.theme);
            router.push(`/e/?id=${id}`);
          }}
        />
      </Block>
    </PageFrame>
  );
}
