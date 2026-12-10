"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseRounded from "@mui/icons-material/CloseRounded";
import AddPhotoAlternateRounded from "@mui/icons-material/AddPhotoAlternateRounded";
import { limits } from "@/lib/limits";
import { deletePost, editMessage, loadOlderPosts, postMessage, postPhoto } from "@/lib/db/posts";
import { FEED_PAGE, newestFirst, oldestKey } from "@/lib/feed";
import { checkPickedImage } from "@/lib/images";
import { track } from "@/lib/analytics";
import { useDisplayName } from "@/lib/hooks/useDisplayName";
import { validateDisplayName } from "@/lib/validation";
import type { Post } from "@/lib/types";
import { Block } from "@/theme/Block";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";

export type FeedBoardProps = {
  eventId: string;
  uid: string;
  isAdmin: boolean;
  /** Newest-window of posts from the live subscription. */
  posts: Record<string, Post> | null;
};

/** Newest first, with a composer, "Load older", and a lightbox for photos (FR-011 to FR-014). */
export function FeedBoard({ eventId, uid, isAdmin, posts }: FeedBoardProps) {
  // Older pages loaded on demand, merged under the live window.
  const [older, setOlder] = useState<Record<string, Post>>({});
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<Post | null>(null);

  const merged = { ...older, ...(posts ?? {}) };
  const list = newestFirst(merged);
  const liveCount = Object.keys(posts ?? {}).length;
  const canLoadOlder = !exhausted && liveCount >= FEED_PAGE;

  async function loadOlder() {
    const key = oldestKey(list.map(([k]) => k));
    if (!key) return;
    setLoadingOlder(true);
    try {
      const page = await loadOlderPosts(eventId, key);
      if (Object.keys(page).length === 0) setExhausted(true);
      setOlder((o) => ({ ...o, ...page }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load older posts.");
    } finally {
      setLoadingOlder(false);
    }
  }

  return (
    <Stack spacing={2}>
      <Block tone="tint" aria-labelledby="feed-title">
        <Typography id="feed-title" variant="h2" component="h2">
          Share with the family
        </Typography>
        <Composer eventId={eventId} uid={uid} onError={setError} />
      </Block>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

      {list.length === 0 && (
        <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
          <Typography variant="body1">No posts yet. Be the first to say hi.</Typography>
        </Box>
      )}

      {list.map(([id, post]) => (
        <PostCard
          key={id}
          eventId={eventId}
          postId={id}
          post={post}
          isOwn={post.uid === uid}
          isAdmin={isAdmin}
          onOpenPhoto={setLightbox}
          onError={setError}
        />
      ))}

      {canLoadOlder && (
        <Button variant="outlined" onClick={loadOlder} disabled={loadingOlder} sx={{ alignSelf: "center" }}>
          {loadingOlder ? "Loading…" : "Load older posts"}
        </Button>
      )}

      <Dialog open={Boolean(lightbox)} onClose={() => setLightbox(null)} maxWidth="lg" fullWidth aria-label="Photo">
        {lightbox?.photo && (
          <Box sx={{ position: "relative", bgcolor: "#1F1F1F" }}>
            <IconButton
              aria-label="Close photo"
              onClick={() => setLightbox(null)}
              sx={{ position: "absolute", top: 8, right: 8, bgcolor: "#FFFFFF", width: 48, height: 48, "&:hover": { bgcolor: "#F4F4F4" } }}
            >
              <CloseRounded />
            </IconButton>
            <Box component="img" src={lightbox.photo.fullUrl} alt={`Photo from ${lightbox.name}`} sx={{ width: "100%", display: "block", maxHeight: "85vh", objectFit: "contain" }} />
          </Box>
        )}
      </Dialog>
    </Stack>
  );
}

function Composer({ eventId, uid, onError }: { eventId: string; uid: string; onError: (m: string | null) => void }) {
  const { name: rememberedName, setName: remember } = useDisplayName();
  const [text, setText] = useState("");
  const [name, setNameInput] = useState(rememberedName);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  function nameOrError(): string | null {
    const n = validateDisplayName(name);
    if (!n.ok) {
      onError(n.error);
      return null;
    }
    remember(n.value);
    return n.value;
  }

  async function post() {
    const body = text.trim();
    if (!body) return onError("Write something first.");
    if (body.length > limits.messageMax) return onError(`Keep messages to ${limits.messageMax} characters or fewer.`);
    const who = nameOrError();
    if (!who) return;
    onError(null);
    setBusy(true);
    try {
      await postMessage(eventId, uid, who, body);
      track.postCreated("message");
      setText("");
    } catch (e) {
      onError(e instanceof Error ? e.message : "Your message didn't post. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function postPicked(file: File | undefined) {
    if (!file) return;
    const problem = checkPickedImage(file);
    if (problem) return onError(problem);
    const who = nameOrError();
    if (!who) return;
    onError(null);
    setBusy(true);
    setProgress("Uploading your photo…");
    try {
      await postPhoto(eventId, uid, who, file);
      track.postCreated("photo");
    } catch (e) {
      onError(e instanceof Error ? e.message : "That photo didn't upload. Check your connection and try again.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <TextField
        label="Your name"
        value={name}
        onChange={(e) => setNameInput(e.target.value)}
        slotProps={{ htmlInput: { maxLength: limits.displayNameMax } }}
        fullWidth
      />
      <TextField
        label="Message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        multiline
        minRows={2}
        fullWidth
        helperText={text.length > limits.messageMax * 0.9 ? `${limits.messageMax - text.length} characters left` : " "}
        slotProps={{ htmlInput: { maxLength: limits.messageMax } }}
      />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button variant="contained" onClick={post} disabled={busy}>
          Post message
        </Button>
        <Button component="label" variant="outlined" startIcon={<AddPhotoAlternateRounded />} disabled={busy}>
          Add a photo
          <input hidden type="file" accept="image/*" onChange={(e) => { postPicked(e.target.files?.[0]); e.target.value = ""; }} />
        </Button>
      </Stack>
      {progress && <Typography role="status">{progress}</Typography>}
    </Stack>
  );
}

function PostCard({
  eventId,
  postId,
  post,
  isOwn,
  isAdmin,
  onOpenPhoto,
  onError,
}: {
  eventId: string;
  postId: string;
  post: Post;
  /** The visitor wrote this post. */
  isOwn: boolean;
  /** The organizer can moderate every post (FR-014). */
  isAdmin: boolean;
  onOpenPhoto: (p: Post) => void;
  onError: (m: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.text ?? "");
  const [confirming, setConfirming] = useState(false);
  const when = new Date(post.createdAt).toLocaleString("en-US", { timeZone: "America/Denver", dateStyle: "medium", timeStyle: "short" });
  // Messages can be edited by their author or the organizer. Photos can't be edited, only deleted.
  const canEdit = post.type === "message" && (isOwn || isAdmin);
  const canDelete = isOwn || isAdmin;

  return (
    <Box component="article" aria-label={`Post by ${post.name}`} sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {post.name} · {when} MST
      </Typography>

      {post.type === "photo" && post.photo ? (
        <Box
          component="button"
          type="button"
          onClick={() => onOpenPhoto(post)}
          aria-label={`Open photo from ${post.name}`}
          sx={{ mt: 2, p: 0, border: 0, bgcolor: "transparent", cursor: "zoom-in", display: "block", width: "100%", borderRadius: "16px", overflow: "hidden", "&:focus-visible": { outline: "3px solid", outlineColor: "secondary.main", outlineOffset: 2 } }}
        >
          <Box
            component="img"
            src={post.photo.thumbUrl}
            alt={`Photo from ${post.name}`}
            width={post.photo.width}
            height={post.photo.height}
            loading="lazy"
            sx={{ width: "100%", height: "auto", display: "block", borderRadius: "16px" }}
          />
        </Box>
      ) : editing ? (
        <Stack spacing={2} sx={{ mt: 2 }}>
          <TextField value={draft} onChange={(e) => setDraft(e.target.value)} multiline minRows={2} fullWidth slotProps={{ htmlInput: { maxLength: limits.messageMax } }} />
          <Stack direction="row" spacing={2}>
            <Button variant="contained" onClick={async () => {
              const text = draft.trim();
              if (!text) return onError("Write something, or delete the message.");
              try {
                await editMessage(eventId, postId, text);
                setEditing(false);
              } catch (e) {
                onError(e instanceof Error ? e.message : "Couldn't save your change.");
              }
            }}>Save</Button>
            <Button variant="text" onClick={() => { setEditing(false); setDraft(post.text ?? ""); }}>Cancel</Button>
          </Stack>
        </Stack>
      ) : (
        <Typography variant="body1" sx={{ mt: 1, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
          {post.text}
        </Typography>
      )}

      {(canEdit || canDelete) && !editing && (
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          {canEdit && <Button size="small" onClick={() => setEditing(true)}>Edit</Button>}
          {canDelete && <Button size="small" color="error" onClick={() => setConfirming(true)}>Delete</Button>}
        </Stack>
      )}

      <ConfirmDeleteDialog
        open={confirming}
        title="Delete this post?"
        message={post.type === "photo" ? "The photo will be removed from the feed for everyone." : "The message will be removed from the feed for everyone."}
        confirmLabel="Delete"
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          const { filesLeftBehind } = await deletePost(eventId, postId, post);
          setConfirming(false);
          if (filesLeftBehind) {
            onError("The post is removed. Its photo file couldn't be deleted from storage. The organizer can clean it up in the Firebase console.");
          }
        }}
      />
    </Box>
  );
}
