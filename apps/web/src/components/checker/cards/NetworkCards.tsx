import en from '@/messages/en/cards.json';
import type { BaselineResponse } from '@/lib/uniqueness-baseline';
import type { FingerprintResult } from '@creepjs/core';
import {
  DataRow,
  FingerprintCollectorCard,
} from '@/components/FingerprintCollectorCard';

export function renderNetworkCollectorCard(
  key: string,
  fingerprint: FingerprintResult,
  _baseline?: BaselineResponse | null,
  t = en
) {
  switch (key) {
    case 'webrtc':
      if (!fingerprint.data.webrtc) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.webrtc}
          hash={fingerprint.data.webrtc.hash}
          timing={fingerprint.timings.webrtc}
          className="md:col-span-2"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <DataRow
                label={t.fields.supported}
                value={
                  fingerprint.data.webrtc.supported ? t.fields.yes : t.fields.no
                }
              />
              <DataRow
                label={t.fields.stun}
                value={
                  fingerprint.data.webrtc.iceServers.stunSupported
                    ? t.fields.yes
                    : t.fields.no
                }
              />
              <DataRow
                label={t.collectors.media}
                value={
                  fingerprint.data.webrtc.mediaDevices
                    ? t.fields.yes
                    : t.fields.no
                }
              />
              <DataRow
                label="getUserMedia"
                value={
                  fingerprint.data.webrtc.getUserMediaSupported
                    ? t.fields.yes
                    : t.fields.no
                }
              />
              <DataRow
                label={t.fields.dataChannel}
                value={
                  fingerprint.data.webrtc.dataChannelSupported
                    ? t.fields.yes
                    : t.fields.no
                }
              />
            </div>
            <div className="space-y-1">
              <DataRow
                label={t.fields.localCandidates}
                value={fingerprint.data.webrtc.candidates.local.length}
              />
              <DataRow
                label={t.fields.ipv4}
                value={fingerprint.data.webrtc.candidates.ipv4.length}
              />
              <DataRow
                label={t.fields.ipv6}
                value={fingerprint.data.webrtc.candidates.ipv6.length}
              />
              <DataRow
                label={t.fields.publicIp}
                value={fingerprint.data.webrtc.candidates.public.length}
              />
              <DataRow
                label={t.fields.connection}
                value={
                  fingerprint.data.webrtc.connection.connectionState ||
                  t.fields.na
                }
              />
            </div>
          </div>
          {fingerprint.data.webrtc.candidates.ipv4.length > 0 && (
            <div className="mt-2 border-t pt-2">
              <div className="text-muted-foreground mb-1 text-xs">
                {t.fields.detectedIPv4}:
              </div>
              <div className="flex flex-wrap gap-2">
                {fingerprint.data.webrtc.candidates.ipv4.map((ip, i) => (
                  <code key={i} className="bg-muted rounded px-2 py-1 text-xs">
                    {ip}
                  </code>
                ))}
              </div>
            </div>
          )}
        </FingerprintCollectorCard>
      );
    case 'serviceWorker':
      if (!fingerprint.data.serviceWorker) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.serviceWorker}
          hash={fingerprint.data.serviceWorker.hash}
          timing={fingerprint.timings.serviceWorker}
        >
          <DataRow
            label={t.fields.supported}
            value={
              fingerprint.data.serviceWorker.supported
                ? t.fields.yes
                : t.fields.no
            }
          />
          <DataRow
            label={t.fields.controller}
            value={
              fingerprint.data.serviceWorker.controller
                ? t.fields.yes
                : t.fields.no
            }
          />
          <DataRow
            label={t.fields.ready}
            value={
              fingerprint.data.serviceWorker.ready ? t.fields.yes : t.fields.no
            }
          />
          {fingerprint.data.serviceWorker.state && (
            <DataRow
              label={t.fields.state}
              value={fingerprint.data.serviceWorker.state}
            />
          )}
          <div className="mt-2 border-t pt-2">
            <div className="text-muted-foreground mb-1 text-xs">
              {t.fields.features}:
            </div>
            <div className="grid gap-1 text-xs sm:grid-cols-2">
              {Object.entries(fingerprint.data.serviceWorker.features).map(
                ([key, value]) => (
                  <div key={key} className="flex justify-between gap-1">
                    <span className="text-muted-foreground">{key}:</span>
                    <span>{value ? t.fields.yes : t.fields.no}</span>
                  </div>
                )
              )}
            </div>
          </div>
        </FingerprintCollectorCard>
      );
    case 'mimeTypes':
      if (!fingerprint.data.mimeTypes) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.mimeTypes}
          hash={fingerprint.data.mimeTypes.hash}
          timing={fingerprint.timings.mimeTypes}
        >
          <DataRow
            label={t.fields.typeCount}
            value={fingerprint.data.mimeTypes.count}
          />
          <div className="text-muted-foreground mt-2 text-sm">
            {t.fields.supportedMime}:
          </div>
          <div
            className="max-h-32 space-y-1 overflow-y-auto text-xs"
            tabIndex={0}
            role="group"
            aria-label={t.fields.supportedMime}
          >
            {fingerprint.data.mimeTypes.types.map((type, i) => (
              <div key={i}>
                {type.type} - {type.description}
              </div>
            ))}
          </div>
        </FingerprintCollectorCard>
      );
    case 'contentWindow':
      if (!fingerprint.data.contentWindow) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.contentWindow}
          hash={fingerprint.data.contentWindow.hash}
          timing={fingerprint.timings.contentWindow}
        >
          <DataRow
            label={t.fields.windowProps}
            value={fingerprint.data.contentWindow.windowPropsCount}
          />
          <DataRow
            label={t.fields.document}
            value={
              fingerprint.data.contentWindow.hasDocument
                ? t.fields.yes
                : t.fields.no
            }
          />
          <DataRow
            label={t.fields.documentProps}
            value={fingerprint.data.contentWindow.documentPropsCount}
          />
        </FingerprintCollectorCard>
      );
    case 'cssMedia':
      if (!fingerprint.data.cssMedia) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.cssMedia}
          hash={fingerprint.data.cssMedia.hash}
          timing={fingerprint.timings.cssMedia}
        >
          <DataRow
            label={t.fields.portrait}
            value={
              fingerprint.data.cssMedia.orientation.portrait
                ? t.fields.yes
                : t.fields.no
            }
          />
          <DataRow
            label={t.fields.landscape}
            value={
              fingerprint.data.cssMedia.orientation.landscape
                ? t.fields.yes
                : t.fields.no
            }
          />
          <div className="text-muted-foreground mt-2 text-sm">
            {t.fields.queries}:
          </div>
          <div
            className="grid max-h-32 grid-cols-2 gap-1 overflow-y-auto text-xs"
            tabIndex={0}
            role="group"
            aria-label={t.fields.queryResults}
          >
            {Object.entries(fingerprint.data.cssMedia.mediaQueryMatches).map(
              ([key, value]) => (
                <div key={key} className="flex justify-between gap-1">
                  <span className="text-muted-foreground truncate">{key}:</span>
                  <span>{value ? t.fields.yes : t.fields.no}</span>
                </div>
              )
            )}
          </div>
        </FingerprintCollectorCard>
      );
    default:
      return null;
  }
}
