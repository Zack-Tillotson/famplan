"use client";

import { useState, type FocusEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import IosShareRounded from "@mui/icons-material/IosShareRounded";
import { track } from "@/lib/analytics";
import { eventLink } from "@/lib/url";
import { QrCode } from "./QrCode";

export type ShareDialogProps = {
  open: boolean;
  onClose: () => void;
  eventId: string;
  title: string;
};

/**
 * Share the event (FR-006): a QR code another phone can scan from this screen, a copy-link
 * button, and the phone's own share sheet where there is one. The link is also shown as text.
 */
export function ShareDialog({ open, onClose, eventId, title }: ShareDialogProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  // The dialog only opens after the page has loaded in the browser, so window is available.
  const url = typeof window === "undefined" ? "" : eventLink(window.location.origin, eventId);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
      track.linkCopied();
    } catch {
      // Clipboard can be blocked; the link is selectable in the field above.
      setStatus("failed");
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, url });
      track.shareSheet();
    } catch {
      // The person closed the share sheet. Nothing to do.
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="share-title">
      <DialogTitle id="share-title">Share this event</DialogTitle>
      <DialogContent>
        <Typography variant="body1" sx={{ mb: 2 }}>
          Have someone point their phone camera at this code to open the event. They can then share it with the next person.
        </Typography>
        <Box sx={{ display: "flex", justifyContent: "center", p: 1, border: "2px solid", borderColor: "divider", borderRadius: "16px", bgcolor: "#FFFFFF" }}>
          {url && <QrCode value={url} label={`QR code that opens ${title}`} size={280} />}
        </Box>
        <TextField
          label="Event link"
          value={url}
          fullWidth
          sx={{ mt: 2 }}
          slotProps={{ input: { readOnly: true }, htmlInput: { onFocus: (e: FocusEvent<HTMLInputElement>) => e.currentTarget.select() } }}
        />
        {status === "copied" && <Alert severity="success" sx={{ mt: 2 }}>Link copied.</Alert>}
        {status === "failed" && (
          <Alert severity="info" sx={{ mt: 2 }}>
            Couldn&apos;t copy automatically. Press and hold the link above to copy it.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 0, flexWrap: "wrap", gap: 1 }}>
        <Button variant="contained" startIcon={<ContentCopyRounded />} onClick={copy}>
          Copy link
        </Button>
        {canShare && (
          <Button variant="outlined" startIcon={<IosShareRounded />} onClick={nativeShare}>
            Share…
          </Button>
        )}
        <Stack sx={{ flex: 1 }} />
        <Button variant="text" onClick={onClose}>
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}
