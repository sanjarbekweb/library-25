"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Retries as soon as the connection returns, or when the reader taps the button. */
export function OfflineRetry() {
  useEffect(() => {
    const goBack = () => window.location.replace("/catalog");
    window.addEventListener("online", goBack);
    return () => window.removeEventListener("online", goBack);
  }, []);

  return (
    <Button
      type="button"
      onClick={() => window.location.reload()}
      className="h-11 rounded-full bg-brand-blue px-6 text-white hover:bg-brand-blue/90"
    >
      <RefreshCw className="h-4 w-4" aria-hidden="true" />
      Try again
    </Button>
  );
}
