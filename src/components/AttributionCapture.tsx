"use client";

import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";

// Runs once per full page load (the root layout stays mounted across
// client-side navigation), which is when UTMs and the referrer are present.
export function AttributionCapture() {
  useEffect(() => {
    captureAttribution();
  }, []);
  return null;
}
