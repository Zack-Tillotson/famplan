"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import EditRounded from "@mui/icons-material/EditRounded";
import EmojiEventsRounded from "@mui/icons-material/EmojiEventsRounded";
import { limits } from "@/lib/limits";
import { track } from "@/lib/analytics";
import { deletePoll, castVote, createPoll, removeVote, updatePoll } from "@/lib/db/polls";
import { useDisplayName } from "@/lib/hooks/useDisplayName";
import { myVoteIds, pollResults, validatePollDraft, type OptionRow } from "@/lib/polls";
import { validateDisplayName } from "@/lib/validation";
import type { Poll, PollVote } from "@/lib/types";
import { Block } from "@/theme/Block";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";

export type PollsBoardProps = {
  eventId: string;
  uid: string;
  isAdmin: boolean;
  polls: Record<string, Poll> | null;
  votes: Record<string, Record<string, PollVote>> | null;
};

/** Teal block with polls below. Results update live (FR-015 to FR-018). */
export function PollsBoard({ eventId, uid, isAdmin, polls, votes }: PollsBoardProps) {
  const [error, setError] = useState<string | null>(null);
  const list = Object.entries(polls ?? {}).sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0));

  return (
    <Stack spacing={2}>
      <Block tone="info" aria-labelledby="polls-title">
        <Typography id="polls-title" variant="h2" component="h2">
          Polls
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          Vote on activities, food or anything fun. Vote for as many options as you like.
        </Typography>
      </Block>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

      <NewPollForm eventId={eventId} uid={uid} onError={setError} />

      {list.length === 0 && (
        <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
          <Typography variant="body1">No polls yet. Start one above.</Typography>
        </Box>
      )}

      {list.map(([pollId, poll]) => (
        <PollCard
          key={pollId}
          eventId={eventId}
          pollId={pollId}
          poll={poll}
          votes={votes?.[pollId] ?? null}
          uid={uid}
          isAdmin={isAdmin}
          onError={setError}
        />
      ))}
    </Stack>
  );
}

type OptionDraft = { id?: string; text: string };

function NewPollForm({ eventId, uid, onError }: { eventId: string; uid: string; onError: (m: string | null) => void }) {
  const { name: rememberedName, setName: remember } = useDisplayName();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<OptionDraft[]>([{ text: "" }, { text: "" }]);
  const [who, setWho] = useState(rememberedName);
  const [busy, setBusy] = useState(false);

  async function create() {
    const result = validatePollDraft(question, options.map((o) => o.text));
    const w = validateDisplayName(who);
    if (!result.ok) return onError(result.error);
    if (!w.ok) return onError(w.error);
    onError(null);
    setBusy(true);
    try {
      await createPoll(eventId, uid, w.value, result.question, result.options);
      track.pollCreated(result.options.length);
      remember(w.value);
      setQuestion("");
      setOptions([{ text: "" }, { text: "" }]);
      setOpen(false);
    } catch (e) {
      onError(e instanceof Error ? e.message : "The poll didn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button variant="contained" size="large" startIcon={<AddRounded />} onClick={() => setOpen(true)} sx={{ alignSelf: "flex-start" }}>
        Start a poll
      </Button>
    );
  }

  return (
    <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
      <Typography variant="h3" component="h3">
        New poll
      </Typography>
      <Stack spacing={2} sx={{ mt: 2 }}>
        <TextField label="Question" value={question} onChange={(e) => setQuestion(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: limits.pollQuestionMax } }} />
        <OptionInputs options={options} onChange={setOptions} />
        <TextField label="Your name" value={who} onChange={(e) => setWho(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: limits.displayNameMax } }} />
        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={create} disabled={busy}>Create poll</Button>
          <Button variant="text" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
        </Stack>
      </Stack>
    </Box>
  );
}

function OptionInputs({ options, onChange }: { options: OptionDraft[]; onChange: (o: OptionDraft[]) => void }) {
  return (
    <Stack spacing={2}>
      {options.map((o, i) => (
        <Stack key={i} direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <TextField
            label={`Option ${i + 1}`}
            value={o.text}
            onChange={(e) => onChange(options.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
            fullWidth
            slotProps={{ htmlInput: { maxLength: limits.pollOptionMax } }}
          />
          {options.length > limits.pollOptionsMin && (
            <IconButton aria-label={`Remove option ${i + 1}`} onClick={() => onChange(options.filter((_, j) => j !== i))} sx={{ width: 48, height: 48 }}>
              <DeleteOutlineRounded />
            </IconButton>
          )}
        </Stack>
      ))}
      {options.length < limits.pollOptionsMax && (
        <Button startIcon={<AddRounded />} onClick={() => onChange([...options, { text: "" }])} sx={{ alignSelf: "flex-start" }}>
          Add an option
        </Button>
      )}
    </Stack>
  );
}

function PollCard({
  eventId,
  pollId,
  poll,
  votes,
  uid,
  isAdmin,
  onError,
}: {
  eventId: string;
  pollId: string;
  poll: Poll;
  votes: Record<string, PollVote> | null;
  uid: string;
  isAdmin: boolean;
  onError: (m: string | null) => void;
}) {
  const results = pollResults(poll.options, votes);
  const isOwn = poll.uid === uid;
  const canManage = isOwn || isAdmin;
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function vote(optionId: string) {
    onError(null);
    try {
      await castVote(eventId, pollId, uid, optionId);
      track.voteCast();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Your vote didn't count. Please try again.");
    }
  }

  async function undo(optionId: string) {
    const mine = myVoteIds(uid, optionId, votes);
    const latest = mine[0];
    if (!latest) return;
    onError(null);
    try {
      await removeVote(eventId, pollId, latest);
    } catch (e) {
      onError(e instanceof Error ? e.message : "That didn't change. Please try again.");
    }
  }

  if (editing) {
    return (
      <EditPollForm
        eventId={eventId}
        pollId={pollId}
        poll={poll}
        votes={votes}
        onDone={() => setEditing(false)}
        onError={onError}
      />
    );
  }

  return (
    <Box component="article" aria-labelledby={`poll-${pollId}`} sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
      <Typography id={`poll-${pollId}`} variant="h3" component="h3" sx={{ overflowWrap: "anywhere" }}>
        {poll.question}
      </Typography>
      <Typography variant="body2" sx={{ mt: 0.5 }}>
        Asked by {poll.name} · {results.total} {results.total === 1 ? "vote" : "votes"}
      </Typography>

      <Stack spacing={2} sx={{ mt: 2 }} role="list" aria-label={`Options for ${poll.question}`}>
        {results.options.map((o) => {
          const mineCount = myVoteIds(uid, o.id, votes).length;
          return (
            <Box key={o.id} role="listitem">
              <Stack direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                <Button
                  variant={mineCount > 0 ? "contained" : "outlined"}
                  onClick={() => vote(o.id)}
                  aria-label={`Vote for ${o.text}`}
                  sx={{ flex: 1, minWidth: 0, justifyContent: "space-between", textAlign: "left", minHeight: 52 }}
                >
                  <span style={{ overflowWrap: "anywhere" }}>{o.text}</span>
                  <span style={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                    {o.count} · {o.percent}%
                  </span>
                </Button>
                {o.leading && (
                  <Chip size="small" icon={<EmojiEventsRounded />} label="Leading" color="success" />
                )}
              </Stack>
              <LinearProgress
                variant="determinate"
                value={o.percent}
                aria-hidden="true"
                sx={{ mt: 1, height: 8, borderRadius: 999, bgcolor: "#E0E0E0", "& .MuiLinearProgress-bar": { borderRadius: 999, bgcolor: "info.main" } }}
              />
              {mineCount > 0 && (
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 1 }}>
                  <Typography variant="body2">You voted {mineCount} {mineCount === 1 ? "time" : "times"}.</Typography>
                  <Button size="small" onClick={() => undo(o.id)}>Remove one vote</Button>
                </Stack>
              )}
            </Box>
          );
        })}
      </Stack>

      {canManage && (
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          {isOwn && <Button size="small" startIcon={<EditRounded />} onClick={() => setEditing(true)}>Edit</Button>}
          {isAdmin && !isOwn && <Button size="small" startIcon={<EditRounded />} onClick={() => setEditing(true)}>Edit</Button>}
          <Button size="small" color="error" startIcon={<DeleteOutlineRounded />} onClick={() => setConfirming(true)}>Delete poll</Button>
        </Stack>
      )}

      <ConfirmDeleteDialog
        open={confirming}
        title="Delete this poll?"
        message="The poll and everyone's votes on it will be removed."
        confirmLabel="Delete poll"
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          await deletePoll(eventId, pollId, Object.keys(votes ?? {}));
          setConfirming(false);
        }}
      />
    </Box>
  );
}

function EditPollForm({
  eventId,
  pollId,
  poll,
  votes,
  onDone,
  onError,
}: {
  eventId: string;
  pollId: string;
  poll: Poll;
  votes: Record<string, PollVote> | null;
  onDone: () => void;
  onError: (m: string | null) => void;
}) {
  const [question, setQuestion] = useState(poll.question);
  const [options, setOptions] = useState<OptionDraft[]>(
    Object.entries(poll.options)
      .sort(([, a], [, b]) => a.order - b.order)
      .map(([id, o]) => ({ id, text: o.text })),
  );
  const [busy, setBusy] = useState(false);

  async function save() {
    const result = validatePollDraft(question, options.map((o) => o.text));
    if (!result.ok) return onError(result.error);
    const rows: OptionRow[] = options.filter((o) => o.text.trim()).map((o) => ({ id: o.id, text: o.text.trim() }));
    onError(null);
    setBusy(true);
    try {
      await updatePoll(eventId, pollId, poll, result.question, rows, votes);
      onDone();
    } catch (e) {
      onError(e instanceof Error ? e.message : "The poll didn't save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
      <Typography variant="h3" component="h3">Edit poll</Typography>
      <Stack spacing={2} sx={{ mt: 2 }}>
        <TextField label="Question" value={question} onChange={(e) => setQuestion(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: limits.pollQuestionMax } }} />
        <OptionInputs options={options} onChange={setOptions} />
        <Typography variant="body2">Removing an option also removes the votes for it.</Typography>
        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={save} disabled={busy}>Save changes</Button>
          <Button variant="text" onClick={onDone} disabled={busy}>Cancel</Button>
        </Stack>
      </Stack>
    </Box>
  );
}
