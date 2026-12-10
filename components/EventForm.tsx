"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { CoverChange } from "@/lib/db/events";
import { checkPickedImage } from "@/lib/images";
import { limits } from "@/lib/limits";
import { validateEventForm, type EventFormValues, type FieldErrors } from "@/lib/schemas";
import { DEFAULT_THEME_ID, EVENT_THEMES, getEventTheme } from "@/theme/eventThemes";
import { useApplyEventTheme } from "@/theme/EventThemeProvider";
import MenuItem from "@mui/material/MenuItem";

export type EventFormProps = {
  initial?: EventFormValues;
  /** Current cover photo URL when editing. */
  currentCoverUrl?: string | null;
  submitLabel: string;
  onSubmit: (values: EventFormValues, cover: CoverChange) => Promise<void>;
};

const empty: EventFormValues = { title: "", date: "", time: "", location: "", description: "", theme: DEFAULT_THEME_ID };

/** Small preview of a theme's main and second colors. Decorative: the name is in the field. */
function ThemeSwatch({ id }: { id: string }) {
  const t = getEventTheme(id);
  return (
    <Stack direction="row" spacing={1} aria-hidden="true" sx={{ flexShrink: 0 }}>
      <Box sx={{ width: 40, height: 40, borderRadius: "50%", bgcolor: t.primary }} />
      <Box sx={{ width: 40, height: 40, borderRadius: "50%", bgcolor: t.secondary }} />
      <Box sx={{ width: 40, height: 40, borderRadius: "50%", bgcolor: t.accent }} />
    </Stack>
  );
}

export function EventForm({ initial = empty, currentCoverUrl = null, submitLabel, onSubmit }: EventFormProps) {
  const [values, setValues] = useState<EventFormValues>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // Preview: the page takes the chosen theme as soon as it is picked.
  useApplyEventTheme(values.theme);

  function field<K extends keyof EventFormValues>(key: K) {
    return (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }));
  }

  function pickFile(picked: File | undefined) {
    if (!picked) return;
    const problem = checkPickedImage(picked);
    setFileError(problem);
    setFile(problem ? null : picked);
    if (!problem) setRemoveCover(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFailure(null);
    const result = validateEventForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    const cover: CoverChange = file
      ? { kind: "replace", file }
      : removeCover
        ? { kind: "remove" }
        : { kind: "keep" };
    setSaving(true);
    try {
      await onSubmit(result.values, cover);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setSaving(false);
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={3}>
        <TextField
          label="Event title"
          value={values.title}
          onChange={field("title")}
          error={Boolean(errors.title)}
          helperText={errors.title}
          slotProps={{ htmlInput: { maxLength: limits.eventTitleMax + 50 } }}
          required
          fullWidth
        />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={3}>
          <TextField
            label="Date"
            type="date"
            value={values.date}
            onChange={field("date")}
            error={Boolean(errors.date)}
            helperText={errors.date}
            slotProps={{ inputLabel: { shrink: true } }}
            required
            fullWidth
          />
          <TextField
            label="Time (Mountain Time)"
            type="time"
            value={values.time}
            onChange={field("time")}
            error={Boolean(errors.time)}
            helperText={errors.time}
            slotProps={{ inputLabel: { shrink: true } }}
            required
            fullWidth
          />
        </Stack>
        <TextField
          label="Where (address or video link)"
          value={values.location}
          onChange={field("location")}
          error={Boolean(errors.location)}
          helperText={errors.location}
          required
          fullWidth
        />
        <TextField
          label="Description (optional)"
          value={values.description}
          onChange={field("description")}
          error={Boolean(errors.description)}
          helperText={errors.description}
          multiline
          minRows={3}
          fullWidth
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
          <TextField
            select
            label="Theme"
            value={values.theme}
            onChange={field("theme")}
            error={Boolean(errors.theme)}
            helperText={errors.theme ?? "Colors the event page for the occasion."}
            fullWidth
          >
            {EVENT_THEMES.map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.label}
              </MenuItem>
            ))}
          </TextField>
          <ThemeSwatch id={values.theme} />
        </Stack>

        <Box>
          <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
            Cover photo (optional)
          </Typography>
          {currentCoverUrl && !removeCover && !file && (
            <Box
              component="img"
              src={currentCoverUrl}
              alt="Current cover photo"
              sx={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: "16px", mb: 2 }}
            />
          )}
          <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap", gap: 1 }}>
            <Button component="label" variant="outlined">
              {file ? "Choose a different photo" : currentCoverUrl ? "Replace photo" : "Add a photo"}
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
            </Button>
            {currentCoverUrl && !file && (
              <Button variant="text" onClick={() => setRemoveCover((r) => !r)}>
                {removeCover ? "Keep current photo" : "Remove photo"}
              </Button>
            )}
          </Stack>
          {file && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Selected: {file.name}
            </Typography>
          )}
          {removeCover && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              The photo will be removed when you save.
            </Typography>
          )}
          {fileError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {fileError}
            </Alert>
          )}
        </Box>

        {failure && <Alert severity="error">{failure}</Alert>}

        <Button type="submit" variant="contained" size="large" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </Button>
      </Stack>
    </Box>
  );
}
