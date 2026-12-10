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
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import HourglassEmptyRounded from "@mui/icons-material/HourglassEmptyRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import EditRounded from "@mui/icons-material/EditRounded";
import { limits } from "@/lib/limits";
import { track } from "@/lib/analytics";
import {
  addClaim,
  addCustomItem,
  addSuggestedItem,
  removeClaim,
  removeItem,
  renameItem,
  updateClaimQuantity,
  updateSuggestedItem,
} from "@/lib/db/potluck";
import { itemCoverage, type ItemStatus } from "@/lib/stats";
import { useDisplayName } from "@/lib/hooks/useDisplayName";
import { parseCount, validateDisplayName, validateItemName } from "@/lib/validation";
import type { PotluckClaim, PotluckItem } from "@/lib/types";
import { Block } from "@/theme/Block";

export type PotluckBoardProps = {
  eventId: string;
  uid: string;
  isAdmin: boolean;
  items: Record<string, PotluckItem> | null;
  claims: Record<string, PotluckClaim> | null;
};

const STATUS_LABEL: Record<ItemStatus, string> = {
  unclaimed: "Nobody yet",
  partial: "Partly covered",
  covered: "Covered",
  over: "Plenty so far",
  open: "Open",
};

/** Text and icon always go with the status, never color alone (DESIGN_SYSTEM 10). */
function StatusChip({ status, claimed, needed }: { status: ItemStatus; claimed: number; needed: number | null }) {
  const label = status === "open" ? `${claimed} signed up` : `${STATUS_LABEL[status]}${needed ? ` · ${claimed} of ${needed}` : ""}`;
  const done = status === "covered" || status === "over";
  return (
    <Chip
      size="small"
      icon={done ? <CheckCircleRounded /> : <HourglassEmptyRounded />}
      label={label}
      color={done ? "success" : "default"}
      variant={done ? "filled" : "outlined"}
    />
  );
}

export function PotluckBoard({ eventId, uid, isAdmin, items, claims }: PotluckBoardProps) {
  const itemList = Object.entries(items ?? {});
  const claimList = Object.entries(claims ?? {});
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't save. Please try again.");
    }
  }

  const suggested = itemList.filter(([, i]) => !i.isCustom);
  const custom = itemList.filter(([, i]) => i.isCustom);

  return (
    <Stack spacing={2}>
      <Block tone="accent" aria-labelledby="potluck-title">
        <Typography id="potluck-title" variant="h2" component="h2">
          What&apos;s for dinner?
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          Pick something to bring. Quantities are guidance, so bring as many as you like.
        </Typography>
      </Block>

      {error && <Alert severity="error">{error}</Alert>}

      {isAdmin && <AddSuggestedForm eventId={eventId} uid={uid} onError={setError} />}

      {suggested.length === 0 && custom.length === 0 && (
        <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
          <Typography variant="body1">Nothing on the list yet.{isAdmin ? " Add the first dish above." : ""}</Typography>
        </Box>
      )}

      {[...suggested, ...custom].map(([itemId, item]) => {
        const mine = claimList.filter(([, c]) => c.itemId === itemId);
        const coverage = itemCoverage(item, mine.map(([, c]) => c));
        return (
          <ItemCard
            key={itemId}
            eventId={eventId}
            uid={uid}
            isAdmin={isAdmin}
            itemId={itemId}
            item={item}
            coverage={coverage}
            claims={mine}
            onError={setError}
            run={run}
          />
        );
      })}

      <AddCustomForm eventId={eventId} uid={uid} onError={setError} />
    </Stack>
  );
}

function AddSuggestedForm({ eventId, uid, onError }: { eventId: string; uid: string; onError: (m: string | null) => void }) {
  const [name, setName] = useState("");
  const [qty, setQty] = useState("1");
  const [busy, setBusy] = useState(false);

  async function add() {
    const n = validateItemName(name);
    const q = parseCount(qty);
    if (!n.ok) return onError(n.error);
    if (q === null) return onError(`Suggested quantity: enter a number from ${limits.countMin} to ${limits.countMax}.`);
    onError(null);
    setBusy(true);
    try {
      await addSuggestedItem(eventId, uid, { name: n.value, quantityNeeded: q });
      track.potluckItemAdded("suggested");
      setName("");
      setQty("1");
    } catch (e) {
      onError(e instanceof Error ? e.message : "That didn't save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
      <Typography variant="h3" component="h3">
        Add a suggested dish
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 2 }}>
        <TextField label="Dish" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
        <TextField label="How many" value={qty} onChange={(e) => setQty(e.target.value)} sx={{ width: { sm: 120 } }} slotProps={{ htmlInput: { inputMode: "numeric" } }} />
        <Button variant="contained" onClick={add} disabled={busy} sx={{ minWidth: 120 }}>
          Add
        </Button>
      </Stack>
    </Box>
  );
}

function AddCustomForm({ eventId, uid, onError }: { eventId: string; uid: string; onError: (m: string | null) => void }) {
  const { name: rememberedName, setName: remember } = useDisplayName();
  const [open, setOpen] = useState(false);
  const [dish, setDish] = useState("");
  const [qty, setQty] = useState("1");
  const [who, setWho] = useState(rememberedName);
  const [busy, setBusy] = useState(false);

  async function add() {
    const d = validateItemName(dish);
    const q = parseCount(qty);
    const w = validateDisplayName(who);
    if (!d.ok) return onError(d.error);
    if (q === null) return onError(`How many? Enter a number from ${limits.countMin} to ${limits.countMax}.`);
    if (!w.ok) return onError(w.error);
    onError(null);
    setBusy(true);
    try {
      await addCustomItem(eventId, uid, { name: d.value, quantity: q, displayName: w.value });
      track.potluckItemAdded("custom");
      remember(w.value);
      setDish("");
      setQty("1");
      setOpen(false);
    } catch (e) {
      onError(e instanceof Error ? e.message : "That didn't save.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button variant="outlined" size="large" startIcon={<AddRounded />} onClick={() => setOpen(true)} sx={{ alignSelf: "flex-start" }}>
        Add something else I&apos;m bringing
      </Button>
    );
  }

  return (
    <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
      <Typography variant="h3" component="h3">
        Something else I&apos;m bringing
      </Typography>
      <Stack spacing={2} sx={{ mt: 2 }}>
        <TextField label="What are you bringing?" value={dish} onChange={(e) => setDish(e.target.value)} fullWidth />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField label="How many" value={qty} onChange={(e) => setQty(e.target.value)} sx={{ width: { sm: 120 } }} slotProps={{ htmlInput: { inputMode: "numeric" } }} />
          <TextField label="Your name" value={who} onChange={(e) => setWho(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: limits.displayNameMax } }} />
        </Stack>
        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={add} disabled={busy}>
            Add to the list
          </Button>
          <Button variant="text" onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}

type ItemCardProps = {
  eventId: string;
  uid: string;
  isAdmin: boolean;
  itemId: string;
  item: PotluckItem;
  coverage: ReturnType<typeof itemCoverage>;
  claims: [string, PotluckClaim][];
  onError: (m: string | null) => void;
  run: (action: () => Promise<void>) => Promise<void>;
};

function ItemCard({ eventId, uid, isAdmin, itemId, item, coverage, claims, run }: ItemCardProps) {
  const { name: rememberedName } = useDisplayName();
  const [qty, setQty] = useState("1");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(item.name);
  const [editNeeded, setEditNeeded] = useState(String(item.quantityNeeded ?? ""));
  const mine = claims.find(([, c]) => c.uid === uid) ?? null;
  const canEditItem = isAdmin || (item.isCustom && item.createdBy === uid);
  const progress = coverage.needed ? Math.min(100, (coverage.claimed / coverage.needed) * 100) : 0;

  function signUp() {
    const q = parseCount(qty);
    if (q === null) return run(async () => { throw new Error(`How many? Enter a number from ${limits.countMin} to ${limits.countMax}.`); });
    const displayName = rememberedName || "Someone";
    return run(async () => {
      await addClaim(eventId, uid, itemId, { name: displayName, quantity: q });
      track.potluckSignUp(q);
      setQty("1");
    });
  }

  function saveEdit() {
    const n = validateItemName(editName);
    if (!n.ok) return run(async () => { throw new Error(n.error); });
    return run(async () => {
      if (item.isCustom) {
        await renameItem(eventId, itemId, n.value);
      } else {
        const q = parseCount(editNeeded);
        if (q === null) throw new Error(`Suggested quantity: enter a number from ${limits.countMin} to ${limits.countMax}.`);
        await updateSuggestedItem(eventId, itemId, { name: n.value, quantityNeeded: q });
      }
      setEditing(false);
    });
  }

  return (
    <Box component="article" aria-labelledby={`item-${itemId}`} sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography id={`item-${itemId}`} variant="h3" component="h3" sx={{ overflowWrap: "anywhere" }}>
            {item.name}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {item.isCustom ? "Added by an attendee" : "Suggested by the organizer"}
          </Typography>
        </Box>
        <StatusChip status={coverage.status} claimed={coverage.claimed} needed={coverage.needed} />
      </Stack>

      {coverage.needed !== null && (
        <Box sx={{ mt: 2 }}>
          <LinearProgress
            variant="determinate"
            value={progress}
            aria-label={`${item.name}: ${coverage.claimed} of ${coverage.needed} signed up`}
            sx={{ height: 12, borderRadius: 999, bgcolor: "#E0E0E0", "& .MuiLinearProgress-bar": { borderRadius: 999, bgcolor: coverage.status === "covered" || coverage.status === "over" ? "success.main" : "primary.main" } }}
          />
        </Box>
      )}

      {claims.length > 0 && (
        <Typography variant="body2" sx={{ mt: 2, overflowWrap: "anywhere" }}>
          Bringing: {claims.map(([, c]) => `${c.name} (${c.quantity})`).join(", ")}
        </Typography>
      )}

      {editing ? (
        <Stack spacing={2} sx={{ mt: 2 }}>
          <TextField label="Dish" value={editName} onChange={(e) => setEditName(e.target.value)} fullWidth />
          {!item.isCustom && (
            <TextField label="Suggested quantity" value={editNeeded} onChange={(e) => setEditNeeded(e.target.value)} sx={{ maxWidth: 220 }} slotProps={{ htmlInput: { inputMode: "numeric" } }} />
          )}
          <Stack direction="row" spacing={2}>
            <Button variant="contained" onClick={saveEdit}>Save</Button>
            <Button variant="text" onClick={() => setEditing(false)}>Cancel</Button>
          </Stack>
        </Stack>
      ) : (
        <Stack spacing={2} sx={{ mt: 2 }}>
          {mine ? (
            <ClaimEditor eventId={eventId} claimId={mine[0]} claim={mine[1]} run={run} />
          ) : (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
              <TextField
                label="How many"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                sx={{ width: { sm: 120 } }}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
              <Button variant="contained" onClick={signUp}>
                I&apos;ll bring this
              </Button>
            </Stack>
          )}

          {(canEditItem || isAdmin) && (
            <Stack direction="row" spacing={1}>
              {canEditItem && (
                <Button startIcon={<EditRounded />} onClick={() => setEditing(true)}>
                  Edit
                </Button>
              )}
              {(canEditItem || isAdmin) && (
                <Button
                  color="error"
                  startIcon={<DeleteOutlineRounded />}
                  onClick={() => run(() => removeItem(eventId, itemId, claims.map(([id]) => id)))}
                >
                  Remove dish
                </Button>
              )}
            </Stack>
          )}
        </Stack>
      )}
    </Box>
  );
}

function ClaimEditor({
  eventId,
  claimId,
  claim,
  run,
}: {
  eventId: string;
  claimId: string;
  claim: PotluckClaim;
  run: (action: () => Promise<void>) => Promise<void>;
}) {
  const [qty, setQty] = useState(String(claim.quantity));
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
      <Typography variant="body1" sx={{ fontWeight: 700 }} id={`claim-${claimId}`}>
        You&apos;re bringing {claim.quantity}
      </Typography>
      <IconButton aria-label="Bring one fewer" onClick={() => setQty(String(Math.max(limits.countMin, (parseCount(qty) ?? 1) - 1)))} sx={{ width: 48, height: 48, border: "2px solid #767676" }}>
        <RemoveRounded />
      </IconButton>
      <TextField
        value={qty}
        onChange={(e) => setQty(e.target.value)}
        size="small"
        sx={{ width: 80 }}
        slotProps={{ htmlInput: { inputMode: "numeric", "aria-labelledby": `claim-${claimId}`, style: { textAlign: "center" } } }}
      />
      <IconButton aria-label="Bring one more" onClick={() => setQty(String(Math.min(limits.countMax, (parseCount(qty) ?? 1) + 1)))} sx={{ width: 48, height: 48, border: "2px solid #767676" }}>
        <AddRounded />
      </IconButton>
      <Button variant="contained" onClick={() => run(async () => {
        const q = parseCount(qty);
        if (q === null) throw new Error(`Enter a number from ${limits.countMin} to ${limits.countMax}.`);
        await updateClaimQuantity(eventId, claimId, q);
      })}>
        Update
      </Button>
      <Button color="error" onClick={() => run(() => removeClaim(eventId, claimId))}>
        Take it off my list
      </Button>
    </Stack>
  );
}
