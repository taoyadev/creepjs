'use client';

import { useMessages } from '@/lib/i18n';
import en from '@/messages/en/shell.json';
import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button, type ButtonProps } from '@/components/ui/button';

interface CopyButtonProps
  extends Pick<ButtonProps, 'variant' | 'size' | 'className' | 'disabled'> {
  /** Text written to the clipboard. */
  value: string;
  /** Visible label; omit for an icon-only button. */
  label?: string;
  /** Accessible name for an icon-only button. */
  ariaLabel?: string;
  /** Toast message on success. */
  successMessage?: string;
  /** Called after a successful copy (e.g. analytics). */
  onCopied?: () => void;
}

/**
 * Shared copy-to-clipboard affordance: icon swap for 2s + sonner toast.
 * Replaces the divergent hand-rolled copy implementations across pages.
 */
export function CopyButton({
  value,
  label,
  ariaLabel,
  successMessage,
  onCopied,
  variant = 'ghost',
  size = label ? 'sm' : 'icon',
  className,
  disabled,
}: CopyButtonProps) {
  const t = useMessages('shell', en);
  const message = successMessage ?? t.success;
  const [manual, setManual] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setManual(null);
      toast.success(message);
      onCopied?.();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setManual(value);
      toast.error(t.denied);
    }
  };

  const Icon = copied ? Check : Copy;

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={copy}
        disabled={disabled}
        aria-label={copied ? message : (ariaLabel ?? label ?? t.copy)}
      >
        <Icon
          className={label ? 'mr-2 h-4 w-4' : 'h-4 w-4'}
          aria-hidden="true"
        />
        {label && (copied ? t.copied : label)}
      </Button>
      {manual === value && (
        <textarea
          readOnly
          aria-label={t.manual}
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          className="bg-background w-full min-w-0 rounded-md border p-2 text-base"
        />
      )}
    </>
  );
}
