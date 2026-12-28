'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiError, fetchJson } from '@/lib/api-client';
import {
  IpInputError,
  isValidIpLiteral,
  lookupPublicIp,
  type PublicIpLookupResult,
} from '@/lib/public-ip-lookup';

const copy = {
  zh: {
    label: 'IP 地址',
    lookup: '查询 IP',
    own: '填入我的公网 IP',
    notice:
      '点击查询会将输入的地址发送给 CreepJS API。选择填入时，API 会识别当前连接的公网 IP，也可能查询其位置和风险。完整报告需另行点击查询。',
    pending: '正在请求数据…',
    filled: '已填入当前连接的公网 IP。点击“查询 IP”查看详情。',
    invalid: '请输入一个 IPv4 或 IPv6 地址，不要包含网址、端口或地址段。',
    failed: '暂时无法获取数据。请检查网络连接，稍后重试。',
    limit: '已达到查询次数上限，请稍后重试。',
    wait: (seconds: number) => `已达到查询次数上限，请在 ${seconds} 秒后重试。`,
    partial: '仅返回部分数据',
    empty: '未返回可用数据。请稍后重试或换一个地址。',
    report: '查询结果',
    cached: '缓存结果',
    country: '国家或地区（估算）',
    network: '网络所属机构',
    risk: '风险评分',
    proxy: '代理',
    detected: '已标记',
    unflagged: '未标记',
    unknown: '未知',
    caution: '未知表示缺少数据。未标记或低分都不能证明连接安全。',
    elevated: '服务返回了高风险标记，请结合具体情况判断。',
    noJs: '查询 IP 需要启用 JavaScript。',
  },
  ru: {
    label: 'IP-адрес',
    lookup: 'Проверить IP',
    own: 'Подставить мой внешний IP',
    notice:
      'При проверке адрес отправляется в API CreepJS. При подстановке API определяет внешний IP и может запросить геолокацию и оценку риска. Полный отчёт запрашивается отдельно.',
    pending: 'Запрашиваем данные…',
    filled:
      'Внешний IP подставлен. Нажмите «Проверить IP», чтобы увидеть сведения.',
    invalid: 'Введите один адрес IPv4 или IPv6 без URL, порта или диапазона.',
    failed:
      'Данные временно недоступны. Проверьте соединение и повторите попытку позже.',
    limit: 'Лимит запросов исчерпан. Повторите попытку позже.',
    wait: (seconds: number) =>
      `Лимит запросов исчерпан. Подождите ${seconds} с и повторите попытку.`,
    partial: 'Получена только часть данных',
    empty: 'Данных нет. Попробуйте позже или проверьте другой адрес.',
    report: 'Результат проверки',
    cached: 'Из кеша',
    country: 'Страна или регион (приблизительно)',
    network: 'Организация сети',
    risk: 'Оценка риска',
    proxy: 'Прокси',
    detected: 'Обнаружено',
    unflagged: 'Не отмечено',
    unknown: 'Нет данных',
    caution:
      'Если сведений нет, риск неизвестен. Низкий балл или отсутствие отметки не гарантируют безопасность.',
    elevated:
      'Сервис отметил повышенный риск. Учитывайте контекст подключения.',
    noJs: 'Для проверки IP включите JavaScript.',
  },
};

export function IpCheck({ locale }: { locale: 'zh' | 'ru' }) {
  const t = copy[locale];
  const [ip, setIp] = useState('');
  const [result, setResult] = useState<PublicIpLookupResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState('');
  const [filled, setFilled] = useState(false);
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => request.current?.abort(), []);

  function edit(value: string) {
    request.current?.abort();
    setBusy(false);
    setIp(value);
    setError('');
    setInvalid(false);
    setFilled(false);
    setResult(null);
  }

  async function run(own: boolean) {
    const address = ip.trim();
    edit(own ? ip : address);
    if (!own && (!isValidIpLiteral(address) || address.includes('%'))) {
      setInvalid(true);
      setError(t.invalid);
      input.current?.focus();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    const signal = controller.signal;
    setBusy(true);
    try {
      if (own) {
        const data = await fetchJson<{ ip?: string }>('/my-ip', {
          signal,
          timeoutMs: 8000,
        });
        if (signal.aborted) return;
        if (typeof data?.ip !== 'string' || !isValidIpLiteral(data.ip)) {
          setError(t.failed);
          return;
        }
        setIp(data.ip);
        setFilled(true);
      } else {
        const next = await lookupPublicIp(address, signal);
        if (!signal.aborted) setResult(next);
      }
    } catch (cause) {
      if (signal.aborted) return;
      if (cause instanceof ApiError && cause.status === 429) {
        setError(cause.retryAfter ? t.wait(cause.retryAfter) : t.limit);
      } else if (
        !own &&
        (cause instanceof IpInputError ||
          (cause instanceof ApiError && cause.status === 400))
      ) {
        setInvalid(true);
        setError(t.invalid);
        input.current?.focus();
      } else {
        setError(t.failed);
      }
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }

  const { location, network, routing, score, classification } =
    result?.data ?? {};
  const flag = (value?: boolean) =>
    value === true ? t.detected : value === false ? t.unflagged : undefined;
  const fields = [
    [t.country, location?.country || location?.country_code],
    ['ASN', network?.asn || routing?.origin_asn],
    [t.network, network?.org || network?.owner],
    [
      t.risk,
      Number.isFinite(score?.risk_score)
        ? String(score?.risk_score)
        : undefined,
    ],
    [t.proxy, flag(classification?.is_proxy)],
    ['VPN', flag(classification?.is_vpn)],
    ['Tor', flag(classification?.is_tor)],
  ] as const;
  const count = fields.filter(
    ([, value]) => typeof value === 'string' && value.trim()
  ).length;
  const title = !count ? t.empty : count < fields.length ? t.partial : t.report;

  return (
    <Card className="min-w-0 space-y-4 p-4 sm:p-6">
      <p className="text-muted-foreground text-sm leading-6" id="ip-notice">
        {t.notice}
      </p>
      <noscript>{t.noJs}</noscript>
      <form
        className="live-only space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) void run(false);
        }}
      >
        <label className="block font-medium" htmlFor="ip-address">
          {t.label}
        </label>
        <Input
          ref={input}
          id="ip-address"
          value={ip}
          onChange={(event) => edit(event.target.value)}
          placeholder="IPv4 / IPv6"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="none"
          aria-invalid={invalid}
          aria-describedby={error ? 'ip-notice ip-error' : 'ip-notice'}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button type="submit" disabled={busy}>
            {t.lookup}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="whitespace-normal"
            disabled={busy}
            onClick={() => void run(true)}
          >
            {t.own}
          </Button>
        </div>
      </form>
      {error && (
        <p role="alert" id="ip-error" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <div role="status" className="space-y-1 text-sm empty:hidden">
        {busy
          ? t.pending
          : filled
            ? t.filled
            : result && (
                <>
                  <p className="font-semibold">{title}</p>
                  <p className="break-all font-mono">{result.data.ip}</p>
                  {result.cached && <p>{t.cached}</p>}
                  {result.highRisk === true && <p>{t.elevated}</p>}
                </>
              )}
      </div>
      {result && count > 0 && (
        <>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {fields.map(([label, value]) => (
              <div key={label} className="bg-muted/50 min-w-0 rounded-lg p-3">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-medium [overflow-wrap:anywhere]">
                  {typeof value === 'string' && value.trim()
                    ? value
                    : t.unknown}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground text-sm leading-6">{t.caution}</p>
        </>
      )}
    </Card>
  );
}
