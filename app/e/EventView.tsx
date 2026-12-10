"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useEffect, useState, type SyntheticEvent } from "react";
import { track } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/AuthProvider";
import { deleteEvent } from "@/lib/db/events";
import { FEED_PAGE } from "@/lib/feed";
import { useDbValue } from "@/lib/hooks/useDbValue";
import type { EventDetails, Poll, PollVote, Post, PotluckClaim, PotluckItem, Rsvp } from "@/lib/types";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { EventHeader } from "@/components/EventHeader";
import { CenteredMessage, PageFrame } from "@/components/EventPageFrame";
import { FeedBoard } from "@/components/FeedBoard";
import { PollsBoard } from "@/components/PollsBoard";
import { ShareDialog } from "@/components/ShareDialog";
import { PotluckBoard } from "@/components/PotluckBoard";
import { RsvpList } from "@/components/RsvpList";
import { RsvpPanel } from "@/components/RsvpPanel";
import { StatsBlock } from "@/components/StatsBlock";
import { Block } from "@/theme/Block";
import { useApplyEventTheme } from "@/theme/EventThemeProvider";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Section = "overview" | "potluck" | "messages" | "polls";

export function EventView() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const validId = UUID.test(id);
  const { authReady, isAdmin, uid } = useAuth();
  const [section, setSection] = useState<Section>("overview");
  const [sharing, setSharing] = useState(false);
  useEffect(() => {
    track.section(section);
  }, [section]);
  const { data: details, loading, error } = useDbValue<EventDetails>(
    validId ? `events/${id}/details` : null,
    authReady && validId,
  );
  // The whole page takes the event's theme while it is open (FR-025).
  useApplyEventTheme(details?.theme);

  // Live sections load only once the event exists and the visitor is signed in.
  const live = authReady && validId && Boolean(details);
  const rsvps = useDbValue<Record<string, Rsvp>>(live ? `events/${id}/rsvps` : null, live);
  const items = useDbValue<Record<string, PotluckItem>>(live ? `events/${id}/potluckItems` : null, live);
  const claims = useDbValue<Record<string, PotluckClaim>>(live ? `events/${id}/potluckClaims` : null, live);
  const posts = useDbValue<Record<string, Post>>(live ? `events/${id}/posts` : null, live, { limitToLast: FEED_PAGE });
  const polls = useDbValue<Record<string, Poll>>(live ? `events/${id}/polls` : null, live);
  const votes = useDbValue<Record<string, Record<string, PollVote>>>(live ? `events/${id}/votes` : null, live);

  if (!validId) {
    return <CenteredMessage title="We couldn't find that event" body="Check the link you were given." />;
  }
  if (error) {
    return <CenteredMessage title="We couldn't open that event" body="Check your connection and reload the page." />;
  }
  if (!authReady || loading) {
    return <PageFrame><Typography role="status">Loading…</Typography></PageFrame>;
  }
  if (!details) {
    return <CenteredMessage title="We couldn't find that event" body="Check the link you were given." />;
  }

  const myRsvp = rsvps.data?.[uid ?? ""] ?? null;
  const tabs: { value: Section; label: string }[] = [
    { value: "overview", label: "Overview" },
    { value: "potluck", label: "Potluck" },
    { value: "messages", label: "Messages" },
    { value: "polls", label: "Polls" },
  ];

  return (
    <>
      <EventHeader details={details} onShare={() => { setSharing(true); track.shareOpened(); }} />
      <ShareDialog open={sharing} onClose={() => setSharing(false)} eventId={id} title={details.title} />
    <PageFrame>
      <Tabs
        value={section}
        onChange={(_: SyntheticEvent, v: Section) => setSection(v)}
        variant="fullWidth"
        aria-label="Event sections"
        sx={{
          minHeight: 48,
          bgcolor: "background.paper",
          borderRadius: "999px",
          p: 0.5,
          "& .MuiTabs-indicator": { display: "none" },
          "& .MuiTab-root": { minHeight: 44, minWidth: 0, px: { xs: 0.5, sm: 2 }, borderRadius: "999px", textTransform: "none", fontWeight: 700, fontSize: { xs: "0.9375rem", sm: "1rem" }, color: "text.primary" },
          "&& .Mui-selected": { bgcolor: "primary.main", color: "primary.contrastText" },
        }}
      >
        {tabs.map((t) => (
          <Tab key={t.value} value={t.value} label={t.label} id={`tab-${t.value}`} aria-controls={`panel-${t.value}`} />
        ))}
      </Tabs>

      {section === "overview" && (
        <Box role="tabpanel" id="panel-overview" aria-labelledby="tab-overview">
          <Stack spacing={2}>
            {details.cover && (
              <Box component="img" src={details.cover.url} alt="Event cover photo" sx={{ width: "100%", maxHeight: 360, objectFit: "cover", borderRadius: "28px" }} />
            )}
            {details.description && (
              <Block tone="paper" sx={{ boxShadow: "none" }}>
                <Typography variant="h3" component="h2">About this event</Typography>
                <Typography variant="body1" sx={{ mt: 1, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                  {details.description}
                </Typography>
              </Block>
            )}
            <StatsBlock rsvps={rsvps.data} items={items.data} claims={claims.data} />
            {uid && <RsvpPanel key={uid} eventId={id} uid={uid} mine={myRsvp} />}
            <Box component="section" aria-labelledby="coming-title">
              <Typography id="coming-title" variant="h3" component="h2" sx={{ mb: 1 }}>Who&apos;s coming</Typography>
              <RsvpList rsvps={rsvps.data ?? {}} />
            </Box>
            {isAdmin && <OrganizerControls id={id} />}
          </Stack>
        </Box>
      )}

      {section === "potluck" && uid && (
        <Box role="tabpanel" id="panel-potluck" aria-labelledby="tab-potluck">
          <PotluckBoard eventId={id} uid={uid} isAdmin={isAdmin} items={items.data} claims={claims.data} />
        </Box>
      )}

      {section === "messages" && uid && (
        <Box role="tabpanel" id="panel-messages" aria-labelledby="tab-messages">
          <FeedBoard eventId={id} uid={uid} isAdmin={isAdmin} posts={posts.data} />
        </Box>
      )}

      {section === "polls" && uid && (
        <Box role="tabpanel" id="panel-polls" aria-labelledby="tab-polls">
          <PollsBoard eventId={id} uid={uid} isAdmin={isAdmin} polls={polls.data} votes={votes.data} />
        </Box>
      )}
    </PageFrame>
    </>
  );
}

function OrganizerControls({ id }: { id: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
      <Button component={Link} href={`/e/edit/?id=${id}`} variant="contained">Edit event</Button>
      <Button variant="outlined" color="error" onClick={() => setConfirming(true)}>Delete event</Button>
      <ConfirmDeleteDialog
        open={confirming}
        title="Delete this event?"
        message="This can't be undone. Everyone's replies, potluck items, photos and polls for this event will be removed."
        confirmLabel="Delete event"
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          await deleteEvent(id);
          track.eventDeleted();
          router.push("/admin/");
        }}
      />
    </Stack>
  );
}
