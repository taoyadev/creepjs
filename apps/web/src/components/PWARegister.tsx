'use client';

import { useEffect } from 'react';
import { toast, Toaster } from 'sonner';
import { useLocale, useMessages } from '@/lib/i18n';
import en from '@/messages/en/shell.json';
import { registerServiceWorker } from '@/lib/service-worker';

export function Notifications() {
  const t = useMessages('shell', en);
  const { dir } = useLocale();
  return (
    <Toaster
      position="top-right"
      expand={false}
      richColors
      closeButton
      dir={dir}
      containerAriaLabel={t.notifications}
      toastOptions={{ closeButtonAriaLabel: t.close }}
    />
  );
}

export function PWARegister() {
  const { update, refresh } = useMessages('shell', en);
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    registerServiceWorker(navigator.serviceWorker, {
      // New service worker available; let the user opt in without
      // blocking the page (no confirm() dialogs).
      promptRefresh: (accept) =>
        toast(update, {
          action: { label: refresh, onClick: accept },
          duration: Infinity,
        }),
      reload: () => window.location.reload(),
    });
  }, [update, refresh]);

  return null;
}
