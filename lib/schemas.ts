import { z } from "zod";
import { limits } from "./limits";
import { isValidDenverDateTime } from "./time";
import { EVENT_THEME_IDS } from "@/theme/eventThemes";

/** What the create and edit event forms collect (FR-001). */
export const eventFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Add a title")
      .max(limits.eventTitleMax, `Keep the title to ${limits.eventTitleMax} characters or fewer`),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time"),
    location: z
      .string()
      .trim()
      .min(1, "Add an address or a link")
      .max(limits.eventLocationMax, `Keep the location to ${limits.eventLocationMax} characters or fewer`),
    description: z
      .string()
      .trim()
      .max(limits.eventDescriptionMax, `Keep the description to ${limits.eventDescriptionMax} characters or fewer`),
    theme: z.enum(EVENT_THEME_IDS as [string, ...string[]], { message: "Pick a theme" }),
  })
  .refine((v) => isValidDenverDateTime(v.date, v.time), {
    path: ["date"],
    message: "That date and time isn't valid",
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

export type FieldErrors = Partial<Record<keyof EventFormValues, string>>;

/** Validates form input and returns either clean values or one message per field. */
export function validateEventForm(
  input: Record<keyof EventFormValues, string>,
): { ok: true; values: EventFormValues } | { ok: false; errors: FieldErrors } {
  const result = eventFormSchema.safeParse(input);
  if (result.success) return { ok: true, values: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof EventFormValues | undefined;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}
