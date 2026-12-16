import { useMemo, useState } from 'react';
import { HUD_FILTERS, SHOWCASE_ITEMS, type ShowcaseFilter, type ShowcaseItem } from '@/data/showcase';
import { PUBLICATIONS } from '@/data/publications';

interface TerminalHudProps {
  visible: boolean;
  activeFilter: ShowcaseFilter;
  lang: 'zh' | 'en';
  onFilterChange: (filter: ShowcaseFilter) => void;
  onJumpToItem: (item: ShowcaseItem) => void;
  onOpenPublicationsWithQuery: (query: string) => void;
}

export default function TerminalHud({
  visible,
  activeFilter,
  lang,
  onFilterChange,
  onJumpToItem,
  onOpenPublicationsWithQuery,
}: TerminalHudProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const quickHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const itemHits = SHOWCASE_ITEMS.filter(
      (it) =>
        it.titleEn.toLowerCase().includes(q) ||
        it.titleZh.toLowerCase().includes(q) ||
        it.summaryEn.toLowerCase().includes(q) ||
        it.summaryZh.toLowerCase().includes(q) ||
        it.keywords.some((k) => k.toLowerCase().includes(q))
    ).map((it) => ({
      type: 'item' as const,
      id: it.id,
      label: lang === 'zh' ? it.titleZh : it.titleEn,
      meta: it.indexLabel,
      item: it,
    }));

    const pubHits = PUBLICATIONS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.venueShort.toLowerCase().includes(q) ||
        p.tagZh.toLowerCase().includes(q) ||
        p.tagEn.toLowerCase().includes(q) ||
        String(p.year).includes(q)
    )
      .slice(0, 3)
      .map((p) => ({
        type: 'pub' as const,
        id: p.id,
        label: `${p.year} ${p.venueShort} · ${p.title.slice(0, 44)}…`,
        meta: 'DOI',
        query: q,
      }));

    return [...itemHits.slice(0, 3), ...pubHits].slice(0, 4);
  }, [query, lang]);

  return (
    <aside
      className="fixed bottom-6 left-5 z-20 w-[min(360px,calc(100vw-40px))] transition-all duration-500 sm:bottom-8 sm:left-8"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 18px, 0)',
        pointerEvents: visible ? 'auto' : 'none',
      }}
      aria-label={lang === 'zh' ? '快速导航与检索终端' : 'Showcase filter and quick search'}
    >
      {/* Live terminal quick-match readout above the category menu */}
      {quickHits.length > 0 && (
        <div className="mb-3 rounded-xl border border-cyan-300/30 bg-black/75 p-3 backdrop-blur-xl">
          <div className="mb-1.5 flex items-center justify-between font-hud text-[10px] tracking-[0.2em] text-cyan-300/85 uppercase">
            <span>{lang === 'zh' ? '匹配结果' : 'MATCHES'}</span>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="cursor-pointer text-slate-400 hover:text-white"
            >
              [ESC]
            </button>
          </div>
          <ul className="space-y-1.5">
            {quickHits.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (hit.type === 'item') {
                      onJumpToItem(hit.item);
                    } else {
                      onOpenPublicationsWithQuery(hit.query);
                    }
                    setQuery('');
                  }}
                  className="at-hud-link flex w-full cursor-pointer items-center gap-2 text-left font-hud text-[11px] tracking-[0.06em]"
                >
                  <span className="text-cyan-300">{'->'}</span>
                  <span className="truncate">{hit.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Signature Active Theory bottom-left prompt & -> links */}
      <p className="mb-2.5 font-hud text-[11px] tracking-[0.2em] text-white/90 uppercase">
        {lang === 'zh' ? '想探索团队哪一部分？' : 'WHAT ARE YOU LOOKING FOR?'}
      </p>

      <nav className="flex flex-col items-start gap-1.5">
        {HUD_FILTERS.map((f) => {
          const isActive = activeFilter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              data-active={isActive}
              onClick={() => onFilterChange(f.key)}
              className="at-hud-link inline-flex cursor-pointer items-center gap-2 font-hud text-[12px] tracking-[0.14em] uppercase"
            >
              <span className={isActive ? 'text-cyan-300' : 'text-cyan-300/70'}>{'->'}</span>
              <span>{lang === 'zh' ? f.zh : f.en}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Theory rounded pill terminal input (expands smoothly on focus) */}
      <div
        className="mt-4 flex items-center gap-2 rounded-full border bg-black/45 px-4 py-2 backdrop-blur-md transition-all duration-300"
        style={{
          width: focused || query ? 'min(330px, 100%)' : '228px',
          borderColor: focused ? 'rgba(126, 249, 255, 0.75)' : 'rgba(255, 255, 255, 0.28)',
          boxShadow: focused ? '0 0 20px -4px rgba(0, 255, 255, 0.35)' : 'none',
        }}
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuery('');
            if (e.key === 'Enter' && quickHits.length > 0) {
              const first = quickHits[0];
              if (first.type === 'item') onJumpToItem(first.item);
              else onOpenPublicationsWithQuery(first.query);
              setQuery('');
            }
          }}
          placeholder={lang === 'zh' ? '检索论文 / 照片 / 方向...' : 'ASK OR FILTER...'}
          className="w-full bg-transparent font-hud text-[11px] tracking-[0.12em] text-white placeholder-slate-400/80 focus:outline-none"
        />
        <span
          className="at-cursor-blink inline-block h-3.5 w-1.5 shrink-0 bg-cyan-300"
          aria-hidden="true"
        />
      </div>
    </aside>
  );
}
