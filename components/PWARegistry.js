"use client";

import { useEffect } from "react";

// Global suppression of third-party extension errors (e.g. CRX Emulator, password managers)
if (typeof window !== "undefined") {
  const isExtensionError = (e) => {
    try {
      const msg = (e && (e.message || (e.reason && (e.reason.message || e.reason)))) || "";
      const filename = (e && e.filename) || "";
      const stack = (e && (e.stack || (e.reason && e.reason.stack))) || "";
      const str = (String(msg) + " " + String(filename) + " " + String(stack)).toLowerCase();
      return (
        str.includes("chrome-extension://") ||
        str.includes("moz-extension://") ||
        str.includes("safari-extension://") ||
        str.includes("chrome: call method") ||
        str.includes("bekkpoinfafbjglppgdobfdeckghdhlo") ||
        (str.includes("window message") && str.includes("timed out"))
      );
    } catch {
      return false;
    }
  };

  // Suppress unhandled rejection events from extensions
  window.addEventListener(
    "unhandledrejection",
    (event) => {
      if (isExtensionError(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );

  // Suppress standard error events from extensions
  window.addEventListener(
    "error",
    (event) => {
      if (isExtensionError(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );

  // Suppress console.error logging for extension noise to avoid triggering Next.js dev overlay
  const originalConsoleError = console.error;
  console.error = function (...args) {
    try {
      const str = args.map((a) => (a && a.stack) || (a && a.message) || String(a)).join(" ").toLowerCase();
      if (
        str.includes("chrome-extension://") ||
        str.includes("chrome: call method") ||
        str.includes("bekkpoinfafbjglppgdobfdeckghdhlo") ||
        (str.includes("window message") && str.includes("timed out"))
      ) {
        return;
      }
    } catch {}
    originalConsoleError.apply(console, args);
  };
}

export default function PWARegistry() {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.location.protocol === "https:" || window.location.hostname === "localhost") {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("/sw.js")
          .then((registration) => {
            console.log("Service Worker registered with scope:", registration.scope);
          })
          .catch((error) => {
            console.error("Service Worker registration failed:", error);
          });
      });
    }
  }, []);

  return null; // This component doesn't render anything
}
