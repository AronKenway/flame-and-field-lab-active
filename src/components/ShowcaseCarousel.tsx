import type { ShowcaseFilter, ShowcaseItem } from '@/data/showcase';
import { ArrowUpRight } from 'lucide-react';

interface ShowcaseCarouselProps {
  items: ShowcaseItem[];
  activeFilter: ShowcaseFilter;
  scrollP: number;
  scrollVel: number;
  lang: 'zh' | 'en';
  contactOpen: boolean;
  onSelectItem: (item: ShowcaseItem) => void;
}

export default function ShowcaseCarousel({
  items,
  activeFilter,
  scrollP,
  scrollVel,
  lang,
  contactOpen,
  onSelectItem,
}: ShowcaseCarouselProps) {
  const filtered =
    activeFilter === 'all' ? items : items.filter((item) => item.filter === activeFilter);

  // Act III spans roughly scrollP 0.35 -> 0.77
  const actStart = 0.35;
  const actEnd = 0.77;
  const localT = (scrollP - actStart) / (actEnd - actStart);

  // Smooth opacity envelope for Act III
  const fadeIn = Math.max(0, Math.min(1, (scrollP - 0.33) / 0.08));
  const fadeOut = Math.max(0, Math.min(1, (0.79 - scrollP) / 0.08));
  const stageOpacity = fadeIn * fadeOut * (contactOpen ? 0.06 : 1);

  if (stageOpacity < 0.015) return null;

  // Map scroll progress across the filtered card deck
  const count = Math.max(1, filtered.length);
  const clampedT = Math.max(0, Math.min(1, localT));
  const activeFloat = clampedT * Math.max(0, count - 1);

  // Authentic scroll-velocity RGB chromatic aberration offset (Active Theory slit-scan feel)
  const chromaPx = Math.min(10, Math.abs(scrollVel) * 320);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center overflow-hidden"
      style={{
        opacity: stageOpacity,
        perspective: '1300px',
      }}
    >
      <div
        className="relative flex h-[480px] w-full max-w-[1280px] items-center justify-center"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {filtered.map((item, idx) => {
          const offset = idx - activeFloat;
          const absOff = Math.abs(offset);
          if (absOff > 2.35) return null;

          // Curved 3D orbital arc wrapping gracefully around the central WebGL helix spine
          const translateX = offset * 540 + (offset === 0 ? 0 : Math.sign(offset) * 48);
          const translateY = Math.abs(offset) * 52 + Math.sin(offset * 1.1) * 16;
          const translateZ = -absOff * 300;
          const rotateY = -offset * 24;
          const rotateZ = offset * 2.0;
          const scale = Math.max(0.64, 1 - absOff * 0.19);
          const cardOpacity = Math.max(0, 1 - absOff * 0.46);
          const isFront = absOff < 0.55;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item)}
              className="at-glass-card group pointer-events-auto absolute h-[320px] w-[min(86vw,540px)] cursor-pointer overflow-hidden rounded-2xl text-left transition-[border-color,box-shadow] duration-300 sm:h-[360px]"
              style={{
                opacity: cardOpacity,
                zIndex: Math.round(50 - absOff * 10),
                transform: `translate3d(${translateX.toFixed(1)}px, ${translateY.toFixed(1)}px, ${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                willChange: 'transform, opacity',
              }}
            >
              {/* Background real lab WebP photo OR iridescent optical mesh gradient */}
              {item.coverImage ? (
                <>
                  <img
                    src={item.coverImage}
                    alt={lang === 'zh' ? item.titleZh : item.titleEn}
                    className="absolute inset-0 h-full w-full object-cover opacity-52 transition-transform duration-700 group-hover:scale-105"
                    style={{
                      filter:
                        chromaPx > 1.2
                          ? `contrast(1.12) saturate(1.18) blur(${Math.min(1.6, chromaPx * 0.15).toFixed(2)}px)`
                          : 'contrast(1.08) saturate(1.1)',
                    }}
                    loading="lazy"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(155deg, ${item.accentFrom} 0%, rgba(4,9,14,0.68) 46%, rgba(2,5,8,0.92) 100%)`,
                    }}
                  />
                </>
              ) : (
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 75% 25%, ${item.accentFrom}, transparent 58%), radial-gradient(circle at 20% 85%, ${item.accentTo}, transparent 58%), linear-gradient(155deg, rgba(10,20,28,0.85), rgba(3,7,12,0.94))`,
                  }}
                />
              )}

              {/* Subtle animated holographic scan band */}
              <div
                className="at-scanline pointer-events-none absolute inset-x-0 top-0 h-24 opacity-20"
                style={{
                  background:
                    'linear-gradient(180deg, transparent, rgba(0,255,255,0.28), transparent)',
                }}
              />

              {/* Inner fine architectural corner tick + index */}
              <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-hud text-[11px] tracking-[0.22em] text-cyan-200/80 uppercase">
                    {item.indexLabel} · {item.glyph}
                  </span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white/80 transition-all duration-300 group-hover:border-cyan-300/70 group-hover:bg-cyan-400/15 group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>

                {/* Center oversized geometric title with scroll-velocity RGB chromatic aberration */}
                <div className="my-auto py-3">
                  <h3
                    className="font-tech text-3xl font-semibold tracking-[0.06em] text-white uppercase sm:text-[2.35rem] sm:leading-[1.06]"
                    style={{
                      textShadow:
                        chromaPx > 0.6
                          ? `${chromaPx.toFixed(1)}px 0 0 rgba(0,255,255,0.65), -${chromaPx.toFixed(1)}px 0 0 rgba(255,80,140,0.55), 0 0 24px rgba(126,249,255,0.3)`
                          : '0 0 24px rgba(126,249,255,0.25)',
                    }}
                  >
                    {lang === 'zh' ? item.titleZh : item.titleEn}
                  </h3>
                  <p className="mt-2 font-hud text-[12px] tracking-[0.08em] text-cyan-100/75">
                    {lang === 'zh' ? item.subtitleZh : item.subtitleEn}
                  </p>
                  <p className="mt-3 line-clamp-2 max-w-md text-xs leading-relaxed text-slate-300/85 sm:text-[13px]">
                    {lang === 'zh' ? item.summaryZh : item.summaryEn}
                  </p>
                </div>

                {/* Bottom telemetry chips */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3.5">
                  <div className="flex flex-wrap gap-2">
                    {(lang === 'zh' ? item.metricsZh : item.metricsEn).map((m) => (
                      <span
                        key={m}
                        className="rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 font-hud text-[10px] tracking-[0.14em] text-slate-200/90 uppercase"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                  <span
                    className="font-hud text-[10px] tracking-[0.18em] text-cyan-300/85 uppercase transition-opacity"
                    style={{ opacity: isFront ? 1 : 0.45 }}
                  >
                    {lang === 'zh' ? '点击展开 →' : 'OPEN →'}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
