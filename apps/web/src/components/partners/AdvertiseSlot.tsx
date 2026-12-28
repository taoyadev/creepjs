'use client';

import { useMessages } from '@/lib/i18n';
import en from '@/messages/en/shell.json';
import { Eye, Mail, PanelLeft, Plus, Zap } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CopyButton } from '@/components/CopyButton';
import { trackEvent } from '@/lib/analytics';

const CONTACT_EMAIL = 'hello@creepjs.org';
const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Advertising on CreepJS'
)}`;

export function AdvertiseSlot({
  openSpots,
  totalSpots,
}: {
  openSpots: number;
  totalSpots: number;
}) {
  const t = useMessages('shell', en);
  const tiles = [
    { icon: Eye, value: t.intent, label: t.intentLabel },
    { icon: PanelLeft, value: t.every, label: t.everyLabel },
  ];

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open)
          trackEvent('button_clicked', {
            label: 'advertise-open',
            section: 'partner-sidebar',
          });
      }}
    >
      <DialogTrigger
        aria-label={t.advertise}
        title={t.advertise}
        className="text-muted-foreground hover:border-primary/50 hover:text-primary focus-visible:ring-ring grid min-h-[5.25rem] w-full place-items-center rounded-xl border-2 border-dashed transition-colors focus-visible:outline-none focus-visible:ring-2"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-xl gap-6 overflow-y-auto sm:p-8">
        <DialogHeader className="space-y-2 text-left">
          <DialogTitle className="text-2xl">{t.adTitle}</DialogTitle>
          <DialogDescription>{t.adText}</DialogDescription>
        </DialogHeader>

        <ul className="grid gap-3 sm:grid-cols-3">
          {tiles.map(({ icon: Icon, value, label }) => (
            <li
              key={value}
              className="bg-muted/40 flex flex-col items-center gap-1 rounded-lg border p-3 text-center"
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-sm font-semibold">{value}</span>
              <span className="text-muted-foreground text-xs">{label}</span>
            </li>
          ))}
          <li className="border-primary/30 bg-primary/5 flex flex-col items-center gap-1 rounded-lg border p-3 text-center">
            <Zap className="text-primary h-5 w-5" aria-hidden="true" />
            <span className="text-primary text-sm font-semibold tabular-nums">
              {openSpots}/{totalSpots}
            </span>
            <span className="text-muted-foreground text-xs">{t.openSpots}</span>
          </li>
        </ul>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold">{t.how}</h3>
          <p className="text-muted-foreground text-sm leading-6">
            {t.placement}
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm">
            {t.ask} <span className="font-semibold">{CONTACT_EMAIL}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={MAILTO}
              onClick={() =>
                trackEvent('button_clicked', {
                  label: 'advertise-email',
                  section: 'partner-sidebar',
                })
              }
              className={buttonVariants({
                size: 'lg',
                className: 'flex-1 gap-2 font-semibold',
              })}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {t.write} {CONTACT_EMAIL}
            </a>
            <CopyButton
              value={CONTACT_EMAIL}
              variant="outline"
              ariaLabel={t.copyMail}
              successMessage={t.copiedMail}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
