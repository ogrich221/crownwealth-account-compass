import { useEffect } from "react";

declare global {
  interface Window {
    Tawk_API?: Record<string, unknown>;
    Tawk_LoadStart?: Date;
  }
}

/** Keep one chat session alive across client-side page navigation. */
export function LiveChat() {
  useEffect(() => {
    if (document.getElementById("tawk-live-chat")) return;

    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    const script = document.createElement("script");
    script.id = "tawk-live-chat";
    script.async = true;
    script.src = "https://embed.tawk.to/6b1c3012a176bc43c45cf6e5/1k9j1nisi";
    script.charset = "UTF-8";
    script.setAttribute("crossorigin", "*");
    document.head.appendChild(script);
  }, []);

  return null;
}