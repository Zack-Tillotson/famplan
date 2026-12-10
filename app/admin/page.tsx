"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { describeAuthError, useAuth } from "@/lib/auth/AuthProvider";
import { useDbValue } from "@/lib/hooks/useDbValue";
import { formatDenver } from "@/lib/time";
import type { EventIndexEntry } from "@/lib/types";
import { Block } from "@/theme/Block";

export default function AdminPage() {
  const { uid, authReady, authError, isAdmin, adminLoaded } = useAuth();
  const ready = authReady && adminLoaded;
  const showEvents = ready && isAdmin;

  return (
    <Box component="main" sx={{ maxWidth: 720, mx: "auto", p: { xs: 1.5, sm: 3 } }}>
      <Block tone="charcoal">
        <Typography variant="body2">Organizer</Typography>
        <Typography variant="h2" component="h1">
          {showEvents ? "Your events" : "Your ID"}
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          {!authReady && "Signing you in…"}
          {authReady && authError && "We couldn't sign you in."}
          {authReady && !authError && !ready && "Checking your access…"}
          {showEvents && "Open an event, or create a new one."}
          {ready && !isAdmin && "You&apos;re not an organizer, so there&apos;s nothing to manage here."}
        </Typography>
      </Block>

      {authError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {describeAuthError(authError)} <code>({authError})</code>
        </Alert>
      )}

      {showEvents && <EventList />}

      {!showEvents && (
        <Box sx={{ mt: 2, bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
          <Typography variant="h3" component="h2">
            Your user ID
          </Typography>
          <Typography variant="body2" sx={{ mt: 1, mb: 2 }}>
            The organizer adds this ID to the admins list in the Firebase console.
          </Typography>
          <Typography component="p" sx={{ fontFamily: "monospace", wordBreak: "break-all" }} aria-label="Your user ID">
            {uid ?? "Not signed in yet"}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

function EventList() {
  const { data, loading, error } = useDbValue<Record<string, EventIndexEntry>>("eventIndex", true);
  const events = Object.entries(data ?? {}).sort(([, a], [, b]) => a.startsAt - b.startsAt);

  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <Button component={Link} href="/admin/new/" variant="contained" size="large" sx={{ alignSelf: "flex-start" }}>
        New event
      </Button>

      {error && <Alert severity="error">We could not load your events: {error}</Alert>}
      {loading && <Typography role="status">Loading events…</Typography>}
      {!loading && !error && events.length === 0 && (
        <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
          <Typography variant="body1">No events yet. Create your first one.</Typography>
        </Box>
      )}

      {events.map(([id, e]) => (
        <Box
          key={id}
          component={Link}
          href={`/e/?id=${id}`}
          sx={{
            display: "block",
            bgcolor: "background.paper",
            borderRadius: "16px",
            p: 3,
            color: "text.primary",
            textDecoration: "none",
            minHeight: 48,
            "&:hover": { outline: "2px solid", outlineColor: "primary.main" },
          }}
        >
          <Typography variant="h3" component="p" sx={{ overflowWrap: "anywhere" }}>
            {e.title}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {formatDenver(e.startsAt)}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}
