"use client";

import { useEffect } from "react";

/** Mendaftarkan service worker hanya pada build produksi agar HMR tidak terganggu. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}
