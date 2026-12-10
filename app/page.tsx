import Typography from "@mui/material/Typography";
import { Hero } from "@/components/Hero";

// Landing page. Never lists events (ARCHITECTURE 5.1).
export default function Home() {
  return (
    <>
      <Hero icons={["🎄", "🎈", "🎂", "🥂", "🏡", "🎁", "🍽️", "🎉"]}>
        <Typography variant="h1" component="h1" sx={{ color: "inherit" }}>
          Family Event Planner
        </Typography>
        <Typography variant="body1" sx={{ mt: 2 }}>
          Open the link you were given to see your family&apos;s event.
        </Typography>
      </Hero>
    </>
  );
}
