import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import { EventThemeProvider } from "@/theme/EventThemeProvider";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Family Event Planner",
  description: "Coordinate a family get-together.",
  // Event URLs are the access secret, so keep the app out of search (ARCHITECTURE 9.3).
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={openSans.variable}>
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <EventThemeProvider>
            <CssBaseline />
            <AuthProvider>
              <AnalyticsTracker />
              {children}
            </AuthProvider>
          </EventThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
