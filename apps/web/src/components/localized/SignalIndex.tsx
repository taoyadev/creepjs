'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FINGERPRINT_TECHNIQUES } from '@/lib/seo-routes';

type Signal = (typeof FINGERPRINT_TECHNIQUES)[number];
type Labels = readonly [zh: string, ru: string];

const categories: Record<Signal['category'], Labels> = {
  Graphics: ['图形渲染', 'Графика'],
  Browser: ['浏览器', 'Браузер'],
  Hardware: ['硬件', 'Оборудование'],
  System: ['系统', 'Система'],
  Audio: ['音频', 'Звук'],
  Privacy: ['隐私', 'Конфиденциальность'],
  Accessibility: ['无障碍', 'Специальные возможности'],
  Network: ['网络', 'Сеть'],
};

const names: Record<Signal['slug'], Labels> = {
  canvas: ['Canvas 指纹', 'Отпечаток Canvas'],
  webgl: ['WebGL 指纹', 'Отпечаток WebGL'],
  navigator: ['Navigator 浏览器信息', 'Сведения Navigator'],
  screen: ['屏幕信息', 'Сведения об экране'],
  fonts: ['可用字体', 'Доступные шрифты'],
  timezone: ['时区信息', 'Часовой пояс'],
  audio: ['音频指纹', 'Аудиоотпечаток'],
  'media-devices': ['音视频设备', 'Аудио- и видеоустройства'],
  'emoji-rendering': ['表情符号渲染', 'Отрисовка эмодзи'],
  'speech-voices': ['语音合成音色', 'Голоса синтезатора речи'],
  'svg-rendering': ['SVG 渲染', 'Отрисовка SVG'],
  'math-precision': ['数学运算精度', 'Точность вычислений'],
  'css-styles': ['CSS 计算样式', 'Вычисленные стили CSS'],
  'text-metrics': ['文字尺寸', 'Метрики текста'],
  'html-element': ['HTML 元素特性', 'Свойства элементов HTML'],
  'console-errors': ['控制台错误', 'Ошибки консоли'],
  'dom-rect': ['DOM 元素边界', 'Границы элементов DOM'],
  'mime-types': ['MIME 类型', 'Типы MIME'],
  'anti-fingerprint': ['防指纹追踪迹象', 'Признаки защиты от сбора отпечатков'],
  'content-window': ['内嵌框架窗口', 'Окно iframe'],
  'css-media': ['CSS 媒体查询', 'Медиазапросы CSS'],
  'screen-frame': ['屏幕预留区域', 'Зарезервированные области экрана'],
  'screen-resolution': ['屏幕分辨率', 'Разрешение экрана'],
  'color-depth': ['色彩深度', 'Глубина цвета'],
  'color-gamut': ['显示色域', 'Цветовой охват'],
  'hardware-concurrency': ['逻辑处理器数量', 'Число логических процессоров'],
  'device-memory': ['设备内存估计值', 'Оценка объёма оперативной памяти'],
  'touch-support': ['触控支持', 'Поддержка сенсорного ввода'],
  monochrome: ['单色显示', 'Монохромный экран'],
  hdr: ['HDR 支持', 'Поддержка HDR'],
  vendor: ['浏览器厂商', 'Разработчик браузера'],
  'vendor-flavors': ['浏览器厂商特性', 'Особенности разных браузеров'],
  plugins: ['浏览器插件', 'Плагины браузера'],
  'pdf-viewer': ['内置 PDF 阅读器', 'Встроенный просмотр PDF'],
  'cookies-enabled': ['Cookie 启用状态', 'Разрешение файлов cookie'],
  'indexed-db': ['IndexedDB 支持', 'Поддержка IndexedDB'],
  'local-storage': ['本地存储', 'Локальное хранилище'],
  'session-storage': ['会话存储', 'Хранилище сеанса'],
  'open-database': ['Web SQL 数据库支持', 'Поддержка Web SQL'],
  languages: ['语言偏好', 'Языковые настройки'],
  platform: ['系统平台', 'Системная платформа'],
  'date-time-locale': ['日期和时间格式', 'Формат даты и времени'],
  architecture: ['处理器架构', 'Архитектура процессора'],
  'cpu-class': ['旧版 CPU 类别', 'Класс процессора (устаревшее свойство)'],
  'os-cpu': ['操作系统和处理器', 'ОС и процессор'],
  'reduced-motion': ['减少动态效果', 'Уменьшение движения'],
  'reduced-transparency': ['降低透明度', 'Уменьшение прозрачности'],
  'inverted-colors': ['反转颜色', 'Инверсия цветов'],
  'forced-colors': ['强制颜色模式', 'Принудительные цвета'],
  contrast: ['对比度偏好', 'Настройка контрастности'],
  'font-preferences': ['字体偏好', 'Настройки шрифтов'],
  'private-click-measurement': [
    '隐私保护点击测量',
    'Конфиденциальный учёт кликов',
  ],
  webrtc: ['WebRTC 指纹', 'Отпечаток WebRTC'],
  'service-worker': ['Service Worker 指纹', 'Отпечаток Service Worker'],
  lies: ['信号一致性检查', 'Проверка согласованности сигналов'],
};

const copy = {
  zh: {
    search: '搜索信号',
    hint: '输入中文或英文名称，如字体、Canvas',
    category: '类别',
    all: '全部类别',
    reset: '清除筛选',
    empty: '没有匹配的信号。请换个关键词或清除筛选。',
    count: (n: number) =>
      `显示 ${n} 项，共 ${FINGERPRINT_TECHNIQUES.length} 项。`,
    note: '详情页为英文。打开后，部分检测会自动开始。',
  },
  ru: {
    search: 'Поиск сигналов',
    hint: 'Название на русском или английском',
    category: 'Категория',
    all: 'Все категории',
    reset: 'Сбросить фильтры',
    empty: 'Сигналы не найдены. Измените запрос или сбросьте фильтры.',
    count: (n: number) =>
      `Показано ${n} из ${FINGERPRINT_TECHNIQUES.length} сигналов.`,
    note: 'Страницы проверок на английском. Некоторые проверки запускаются при открытии.',
  },
};

const groups = [
  ...new Set(FINGERPRINT_TECHNIQUES.map((item) => item.category)),
];

export function SignalIndex({ locale }: { locale: 'zh' | 'ru' }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const language = locale === 'zh' ? 0 : 1;
  const text = copy[locale];
  const term = query.trim().toLowerCase();
  const visible = FINGERPRINT_TECHNIQUES.filter((item) => {
    if (category && category !== item.category) return false;
    const searchable = [
      names[item.slug][language],
      item.name,
      item.slug,
      categories[item.category][language],
      item.category,
    ];
    return searchable.some((label) => label.toLowerCase().includes(term));
  });

  return (
    <section aria-label={text.search} className="space-y-5">
      <div className="live-only bg-card grid items-end gap-3 rounded-xl border p-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <label className="min-w-0 space-y-2 text-sm font-semibold">
          <span>{text.search}</span>
          <Input
            type="search"
            autoComplete="off"
            placeholder={text.hint}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-describedby="signal-count"
            className="font-normal"
          />
        </label>
        <label className="min-w-0 space-y-2 text-sm font-semibold">
          <span>{text.category}</span>
          <select
            className="bg-background border-input h-11 w-full rounded-md border px-3 text-base font-normal md:text-sm"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-describedby="signal-count"
          >
            <option value="">{text.all}</option>
            {groups.map((group) => (
              <option key={group} value={group}>
                {categories[group][language]}
              </option>
            ))}
          </select>
        </label>
        {(query || category) && (
          <Button
            type="button"
            variant="outline"
            className="justify-self-start"
            onClick={() => {
              setQuery('');
              setCategory('');
            }}
          >
            {text.reset}
          </Button>
        )}
      </div>
      <p
        id="signal-count"
        role="status"
        className="text-muted-foreground text-sm leading-6"
      >
        {visible.length
          ? `${text.count(visible.length)} ${text.note}`
          : text.empty}
      </p>
      {groups.map((group) => {
        const items = visible.filter((item) => item.category === group);
        if (!items.length) return null;
        return (
          <section key={group} className="space-y-3">
            <h2 className="text-lg font-semibold">
              {categories[group][language]}{' '}
              <span className="text-muted-foreground text-sm font-normal">
                ({items.length})
              </span>
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <li key={item.slug}>
                  <a
                    href={`/fingerprint/${item.slug}`}
                    hrefLang="en"
                    className="hover:bg-muted/50 block h-full space-y-1 rounded-lg border p-4 [overflow-wrap:anywhere]"
                  >
                    <span className="text-primary block font-semibold">
                      {names[item.slug][language]}
                    </span>
                    <span
                      lang="en"
                      className="text-muted-foreground block text-sm"
                    >
                      {item.name} · EN
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
