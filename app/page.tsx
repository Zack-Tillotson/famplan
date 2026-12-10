import Typography from "@mui/material/Typography";
import { Block } from "@/theme/Block";

// Landing page. Never lists events (ARCHITECTURE 5.1).
export default function Home() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 12 }}>
      <Block tone="primary">
        <Typography variant="h1" component="h1">
          Family Event Planner
        </Typography>
        <Typography variant="body1" sx={{ mt: 2 }}>
          Open the link you were given to see your family&apos;s event.
        </Typography>
      </Block>
    </main>
  );
}
