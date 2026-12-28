import { ShellText } from '@/components/ShellText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { PartnerTracking } from './PartnerTracking';
import {
  providersForPlacement,
  type ActiveProxyProvider,
  type PartnerPlacement,
} from '@/lib/proxy-providers';

export function PartnerDisclosure() {
  return (
    <p className="text-muted-foreground text-sm leading-6">
      <ShellText name="disclosure" />
    </p>
  );
}

/** Primary action plus the adjacent sponsorship label the spec requires. */
function OutboundAction({
  provider,
  placement,
}: {
  provider: ActiveProxyProvider;
  placement: PartnerPlacement;
}) {
  // IP results stay visually below the lookup itself, so no filled button there.
  const variant = placement === 'partner-ip-result' ? 'secondary' : 'default';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <a
        href={provider.outboundUrls[placement]}
        data-partner-outbound="true"
        rel="sponsored noopener noreferrer"
        referrerPolicy="no-referrer"
        className={buttonVariants({
          variant,
          className: 'w-full gap-1 font-semibold sm:w-auto',
        })}
      >
        <ShellText name="plans" />
        <span className="sr-only"> · {provider.name}</span>
        <span aria-hidden="true">→</span>
      </a>
      <span className="text-muted-foreground text-xs">
        <ShellText name="commission" />
      </span>
    </div>
  );
}

function CardTop({
  provider,
  rank,
}: {
  provider: ActiveProxyProvider;
  rank?: number;
}) {
  return (
    <CardHeader className="space-y-2">
      <CardTitle as="h3" className="flex items-baseline gap-2">
        {rank !== undefined && (
          <span className="text-muted-foreground text-base tabular-nums">
            {rank}.
          </span>
        )}
        {provider.name}
      </CardTitle>
      <p className="text-muted-foreground text-sm">
        <span lang="en">{provider.productTypes.join(' · ')}</span>
      </p>
      <p className="pt-1 text-lg font-semibold">
        <span lang="en">{provider.priceFrom}</span>
        <span className="text-muted-foreground ml-2 text-xs font-normal">
          <ShellText name="checked" />{' '}
          <time dateTime={provider.verifiedAt}>{provider.verifiedAt}</time>
        </span>
      </p>
      <p className="text-sm leading-6">
        <span className="font-semibold">
          <ShellText name="best" /> ·{' '}
        </span>
        <span lang="en">{provider.bestFor.join('; ')}</span>
      </p>
    </CardHeader>
  );
}

function CompactCard({
  provider,
  placement,
}: {
  provider: ActiveProxyProvider;
  placement: PartnerPlacement;
}) {
  return (
    <Card className="flex h-full min-w-0 flex-col [overflow-wrap:anywhere]">
      <CardTop provider={provider} />
      <CardContent className="mt-auto space-y-3 text-sm leading-6">
        <p className="text-muted-foreground">
          <span className="text-foreground font-semibold">
            <ShellText name="billing" /> ·{' '}
          </span>
          <span lang="en">{provider.billing}</span>
        </p>
        <p className="text-muted-foreground">
          <span className="text-foreground font-semibold">
            <ShellText name="limits" /> ·{' '}
          </span>
          <span lang="en">{provider.limitations[0]}</span>
        </p>
        <OutboundAction provider={provider} placement={placement} />
        <a
          hrefLang="en"
          href={`/proxy-providers#${provider.id}`}
          className="text-primary inline-flex min-h-11 items-center underline underline-offset-4"
        >
          <ShellText name="compare" />
        </a>
      </CardContent>
    </Card>
  );
}

function DirectoryCard({
  provider,
  rank,
}: {
  provider: ActiveProxyProvider;
  rank: number;
}) {
  return (
    <Card
      id={provider.id}
      className="section-anchor flex h-full min-w-0 flex-col [overflow-wrap:anywhere]"
    >
      <CardTop provider={provider} rank={rank} />
      <CardContent className="flex flex-1 flex-col gap-4 text-sm leading-6">
        <OutboundAction provider={provider} placement="partner-directory" />
        <div>
          <p className="font-semibold">Limitations</p>
          <ul className="text-muted-foreground list-disc pl-5">
            {provider.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {[
            ['Billing unit', provider.billing],
            ['Minimum purchase', provider.minimumPurchase],
            ['Regions', provider.regions],
            ['Protocols', provider.protocols],
            ['Sessions', provider.sessionPolicy],
            ['Support', provider.support],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="font-semibold">{label}</dt>
              <dd className="text-muted-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-muted-foreground mt-auto text-xs leading-5">
          Sources:{' '}
          {[
            { title: 'Official website', url: provider.websiteUrl },
            ...provider.sources,
          ].map((source, index) => (
            <span key={source.url}>
              {index > 0 && ' · '}
              <a
                href={source.url}
                rel="sponsored noopener noreferrer"
                referrerPolicy="no-referrer"
                className="text-primary underline underline-offset-4"
              >
                {source.title}
              </a>
            </span>
          ))}
          . Confirm current terms with the provider.
        </p>
      </CardContent>
    </Card>
  );
}

export function PartnerCards({ placement }: { placement: PartnerPlacement }) {
  const providers = providersForPlacement(placement);
  if (!providers.length) return null;
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      {providers.map((provider, index) => (
        <PartnerTracking
          key={provider.id}
          providerId={provider.id}
          placement={placement}
        >
          {placement === 'partner-directory' ? (
            <DirectoryCard provider={provider} rank={index + 1} />
          ) : (
            <CompactCard provider={provider} placement={placement} />
          )}
        </PartnerTracking>
      ))}
    </div>
  );
}

export function IpPartnerRecommendations() {
  if (!providersForPlacement('partner-ip-result').length) return null;
  return (
    <section
      aria-labelledby="ip-partners-heading"
      className="space-y-4 border-t pt-6"
    >
      <div className="space-y-2">
        <h2 id="ip-partners-heading" className="text-xl font-semibold">
          <ShellText name="partnerTitle" />
        </h2>
        <p className="text-muted-foreground text-sm">
          <ShellText name="partnerExplanation" />
        </p>
        <PartnerDisclosure />
      </div>
      <PartnerCards placement="partner-ip-result" />
    </section>
  );
}
