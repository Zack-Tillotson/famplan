"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import { limits } from "@/lib/limits";
import { removeRsvp, saveRsvp } from "@/lib/db/rsvps";
import { track } from "@/lib/analytics";
import { useDisplayName } from "@/lib/hooks/useDisplayName";
import { parseCount, validateDisplayName } from "@/lib/validation";
import type { Rsvp, RsvpStatus } from "@/lib/types";
import { Block } from "@/theme/Block";

export type RsvpPanelProps = {
  eventId: string;
  uid: string;
  /** This user's existing reply, if any. */
  mine: Rsvp | null;
};

/** "Are you coming?" block (FR-003). Attending needs a headcount; not attending doesn't. */
export function RsvpPanel({ eventId, uid, mine }: RsvpPanelProps) {
  const { name: rememberedName, setName } = useDisplayName();
  const [status, setStatus] = useState<RsvpStatus | null>(mine?.status ?? null);
  const [headcount, setHeadcount] = useState<string>(String(mine?.headcount ?? 1));
  const [name, setNameInput] = useState(mine?.name ?? rememberedName);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    setSaved(false);
    if (!status) {
      setError("Choose Attending or Not attending.");
      return;
    }
    const nameResult = validateDisplayName(name);
    if (!nameResult.ok) {
      setError(nameResult.error);
      return;
    }
    let count = 0;
    if (status === "attending") {
      const parsed = parseCount(headcount);
      if (parsed === null) {
        setError(`How many people are coming? Enter a number from ${limits.countMin} to ${limits.countMax}.`);
        return;
      }
      count = parsed;
    }
    setBusy(true);
    try {
      await saveRsvp(eventId, uid, { name: nameResult.value, status, headcount: count });
      track.rsvp(status, count);
      setName(nameResult.value);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your reply didn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    setBusy(true);
    try {
      await removeRsvp(eventId, uid);
      setStatus(null);
      setSaved(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your reply didn't change. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const count = parseCount(headcount) ?? 1;

  return (
    <Block tone="paper" sx={{ boxShadow: "none" }} aria-labelledby="rsvp-title">
      <Typography id="rsvp-title" variant="h2" component="h2">
        Are you coming?
      </Typography>

      <Stack spacing={3} sx={{ mt: 2 }}>
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={status}
          onChange={(_, value: RsvpStatus | null) => value && setStatus(value)}
          aria-label="Your reply"
        >
          <ToggleButton value="attending" sx={{ minHeight: 56, borderRadius: "999px", fontWeight: 700 }}>
            {status === "attending" && <CheckRounded sx={{ mr: 1 }} />}
            I&apos;m coming
          </ToggleButton>
          <ToggleButton value="not_attending" sx={{ minHeight: 56, borderRadius: "999px", fontWeight: 700 }}>
            {status === "not_attending" && <CheckRounded sx={{ mr: 1 }} />}
            Can&apos;t make it
          </ToggleButton>
        </ToggleButtonGroup>

        {status === "attending" && (
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Typography variant="body1" sx={{ fontWeight: 700 }} id="headcount-label">
              How many people?
            </Typography>
            <IconButton
              aria-label="One fewer person"
              onClick={() => setHeadcount(String(Math.max(limits.countMin, count - 1)))}
              disabled={count <= limits.countMin}
              sx={{ width: 48, height: 48, border: "2px solid #767676" }}
            >
              <RemoveRounded />
            </IconButton>
            <TextField
              value={headcount}
              onChange={(e) => setHeadcount(e.target.value)}
              slotProps={{ htmlInput: { inputMode: "numeric", "aria-labelledby": "headcount-label", style: { textAlign: "center", width: 72 } } }}
              size="small"
            />
            <IconButton
              aria-label="One more person"
              onClick={() => setHeadcount(String(Math.min(limits.countMax, count + 1)))}
              disabled={count >= limits.countMax}
              sx={{ width: 48, height: 48, border: "2px solid #767676" }}
            >
              <AddRounded />
            </IconButton>
          </Stack>
        )}

        {status && (
          <TextField
            label="Your name"
            value={name}
            onChange={(e) => setNameInput(e.target.value)}
            helperText="So everyone knows who replied."
            slotProps={{ htmlInput: { maxLength: limits.displayNameMax } }}
            required
            fullWidth
          />
        )}

        {error && <Alert severity="error">{error}</Alert>}
        {saved && <Alert severity="success">Got it, thanks{name ? `, ${name}` : ""}!</Alert>}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button variant="contained" size="large" onClick={save} disabled={busy || !status}>
            {mine ? "Save my reply" : "Send my reply"}
          </Button>
          {mine && (
            <Button variant="text" onClick={clear} disabled={busy}>
              Remove my reply
            </Button>
          )}
        </Stack>
      </Stack>
    </Block>
  );
}
