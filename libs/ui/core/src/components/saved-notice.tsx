'use client';

import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from './alert';
import { Button } from './button';

export interface SavedNoticeProps {
  message: string;
  title?: string;
  durationMs?: number;
}

/** Success notice announced after a mutation completes. */
export function SavedNotice({
  message,
  title = 'Changes saved',
  durationMs = 4500,
}: SavedNoticeProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), durationMs);
    return () => window.clearTimeout(timeout);
  }, [message, durationMs]);

  if (!message || !visible) return null;

  return (
    <div className="fixed top-16 right-4 z-[60] w-[min(24rem,calc(100vw-2rem))]">
      <Alert role="status" className="bg-card shadow-lg">
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="mt-2"
          onClick={() => setVisible(false)}
        >
          Dismiss
        </Button>
      </Alert>
    </div>
  );
}
