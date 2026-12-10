"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";

/** Shared page wrapper: 720 px centered column with the page gutter (DESIGN_SYSTEM 4.3). */
export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <Box component="main" sx={{ maxWidth: 720, mx: "auto", p: { xs: 1.5, sm: 3 }, display: "flex", flexDirection: "column", gap: 2 }}>
      {children}
    </Box>
  );
}

export function CenteredMessage({ title, body, actionHref, actionLabel }: { title: string; body: string; actionHref?: string; actionLabel?: string }) {
  return (
    <PageFrame>
      <Box sx={{ bgcolor: "background.paper", borderRadius: "28px", p: 4 }}>
        <Typography variant="h2" component="h1">
          {title}
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          {body}
        </Typography>
        {actionHref && actionLabel && (
          <Stack sx={{ mt: 3 }}>
            <Button component={Link} href={actionHref} variant="contained" sx={{ alignSelf: "flex-start" }}>
              {actionLabel}
            </Button>
          </Stack>
        )}
      </Box>
    </PageFrame>
  );
}
