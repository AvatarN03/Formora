"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toast } from "@/components/ui/toast";

interface CopyLinkOptions {
  key?: string | number;
  successTitle?: string;
  successDescription?: string;
  errorDescription?: string;
  resetDelayMs?: number;
}

/** Build the full public URL for a form's share token when running in the browser. */
export function buildPublicFormUrl(shareURL: string) {
  const path = `/f/${shareURL}`;
  return typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
}

/** Copy a public form URL to the clipboard with toast feedback and timer cleanup. */
export function useCopyPublicLink() {
  const [copiedKey, setCopiedKey] = useState<string | number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copyUrl = useCallback(
    async (
      url: string,
      {
        key = "default",
        successTitle = "Link copied",
        successDescription = "The public form link is ready to share.",
        errorDescription = "Open the public form and copy the URL manually.",
        resetDelayMs = 1600,
      }: CopyLinkOptions = {},
    ) => {
      try {
        await navigator.clipboard.writeText(url);
        setCopiedKey(key);
        toast.add({
          title: successTitle,
          description: successDescription,
          type: "success",
        });

        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
          timerRef.current = null;
        }, resetDelayMs);
      } catch {
        toast.add({
          title: "Unable to copy link",
          description: errorDescription,
          type: "error",
        });
      }
    },
    [],
  );

  const copyShareUrl = useCallback(
    (shareURL: string, options?: CopyLinkOptions) =>
      copyUrl(buildPublicFormUrl(shareURL), options),
    [copyUrl],
  );

  return { copiedKey, copyUrl, copyShareUrl };
}
