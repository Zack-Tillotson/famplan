import "@mui/material/styles";

// Event themes add a light block color (the feed block) beside the standard palette slots.
declare module "@mui/material/styles" {
  interface Palette {
    tint: string;
  }
  interface PaletteOptions {
    tint?: string;
  }
}
