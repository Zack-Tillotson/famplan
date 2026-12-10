"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { startAnalytics, trackPageView } from "@/lib/analytics";

/** Starts analytics and reports each page view when the route changes (including in-app navigation). */
export function AnalyticsTracker() {
  const pathname = usePathname();
  useEffect(() => {
    startAnalytics().then(() => trackPageView(pathname));
  }, [pathname]);
  return null;
}
