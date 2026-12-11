"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import GoogleIcon from "@mui/icons-material/Google";
import { describeAuthError, useAuth } from "@/lib/auth/AuthProvider";
import { useDbValue } from "@/lib/hooks/useDbValue";
import { formatDenver } from "@/lib/time";
import type { EventIndexEntry } from "@/lib/types";
import { Block } from "@/theme/Block";

export default function AdminPage() {
  const { uid, authReady, authError, isAdmin, adminLoaded, isGoogle, email, signInWithGoogle, signOutUser } = useAuth();
  const ready = authReady && adminLoaded;
  const showEvents = ready && isAdmin;

  return (
    <Box component="main" sx={{ maxWidth: 720, mx: "auto", p: { xs: 1.5, sm: 3 } }}>
      <Block tone="charcoal">
        <Typography variant="body2">Organizer</Typography>
        <Typography variant="h2" component="h1">
          {showEvents ? "Your events" : "Organizer sign-in"}
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          {!authReady && "Signing you in…"}
          {authReady && authError && "We couldn't sign you in."}
          {authReady && !authError && !isGoogle && "Organizers sign in with Google to manage events."}
          {authReady && isGoogle && !ready && "Checking your access…"}
          {showEvents && "Open an event, or create a new one."}
          {ready && isGoogle && !isAdmin && "You're signed in, but this account isn't on the organizer list yet."}
        </Typography>
      </Block>

      {authError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {describeAuthError(authError)} <code>({authError})</code>
        </Alert>
      )}

      {showEvents && (
        <Stack spacing={2} sx={{ mt: 2 }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
            <Typography variant="body2">Signed in as {email}</Typography>
            <Button variant="text" onClick={() => signOutUser()}>Sign out</Button>
          </Stack>
          <EventList />
        </Stack>
      )}

      {!showEvents && (
        <SignInPanel
          uid={uid}
          isGoogle={isGoogle}
          email={email}
          ready={ready}
          onGoogle={signInWithGoogle}
          onSignOut={signOutUser}
        />
      )}
    </Box>
  );
}

function SignInPanel({
  uid,
  isGoogle,
  email,
  ready,
  onGoogle,
  onSignOut,
}: {
  uid: string | null;
  isGoogle: boolean;
  email: string | null;
  ready: boolean;
  onGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function google() {
    setError(null);
    setBusy(true);
    try {
      await onGoogle();
    } catch (e) {
      const code = (e as { code?: string } | null)?.code ?? "unknown";
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setError(describeAuthError(code));
      }
    } finally {
      setBusy(false);
    }
  }

  async function copyId() {
    if (!uid) return;
    try {
      await navigator.clipboard.writeText(uid);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      {!isGoogle && (
        <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
          <Typography variant="h3" component="h2">
            Sign in as an organizer
          </Typography>
          <Typography variant="body2" sx={{ mt: 1, mb: 2 }}>
            Use the Google account that should manage events. Visitors don&apos;t need to sign in.
          </Typography>
          <Button variant="contained" size="large" startIcon={<GoogleIcon />} onClick={google} disabled={busy || !ready}>
            {busy ? "Opening Google…" : "Sign in with Google"}
          </Button>
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </Box>
      )}

      {isGoogle && (
        <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
          <Typography variant="h3" component="h2">
            Not on the organizer list yet
          </Typography>
          <Typography variant="body2" sx={{ mt: 1, mb: 2 }}>
            Signed in as {email}. Give the developer this ID to add to the admins list in the Firebase console:
          </Typography>
          <Typography component="p" sx={{ fontFamily: "monospace", wordBreak: "break-all" }} aria-label="Your user ID">
            {uid ?? "…"}
          </Typography>
          <Stack direction="row" spacing={2} sx={{ mt: 2, flexWrap: "wrap" }}>
            <Button variant="contained" onClick={copyId} disabled={!uid}>Copy ID</Button>
            <Button variant="text" onClick={() => onSignOut()}>Sign out</Button>
          </Stack>
          {copied && <Alert severity="success" sx={{ mt: 2 }}>Copied.</Alert>}
        </Box>
      )}

      <Typography variant="body2">
        Visitors who open an event link don&apos;t need an account. <Link href="/">Back to the start</Link>
      </Typography>
    </Stack>
  );
}

function EventList() {
  const { data, loading, error } = useDbValue<Record<string, EventIndexEntry>>("eventIndex", true);
  const events = Object.entries(data ?? {}).sort(([, a], [, b]) => a.startsAt - b.startsAt);

  return (
    <Stack spacing={2}>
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
