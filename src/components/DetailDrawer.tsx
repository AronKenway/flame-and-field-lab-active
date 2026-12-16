import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { PATENTS, PUBLICATIONS, type PubCategory } from '@/data/publications';
import { LAB_ALBUMS, LAB_PHOTOS } from '@/data/photos';
import type { ShowcaseItem } from '@/data/showcase';

export interface DrawerState {
  kind: ShowcaseItem['drawerKind'];
  initialQuery?: string;
}

interface DetailDrawerProps {
  drawer: DrawerState | null;
  lang: 'zh' | 'en';
  onClose: () => void;
}

export default function DetailDrawer({ drawer, lang, onClose }: DetailDrawerProps) {
  const [pubCat, setPubCat] = useState<'all' | PubCategory>('all');
  const [pubQuery, setPubQuery] = useState(drawer?.initialQuery ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredPubs = useMemo(() => {
    const q = (pubQuery || drawer?.initialQuery || '').trim().toLowerCase();
    return PUBLICATIONS.filter((p) => {
      if (pubCat !== 'all' && p.category !== pubCat) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.venue.toLowerCase().includes(q) ||
        p.venueShort.toLowerCase().includes(q) ||
        p.authors.join(' ').toLowerCase().includes(q) ||
        p.tagZh.toLowerCase().includes(q) ||
        p.tagEn.toLowerCase().includes(q) ||
        String(p.year).includes(q)
      );
    });
  }, [pubCat, pubQuery, drawer?.initialQuery]);

  if (!drawer) return null;

  const albumKey = drawer.kind === 'album-nanbei' ? 'nanbei' : drawer.kind === 'album-nanjing' ? 'nanjing' : null;
  const albumPhotos = albumKey ? LAB_PHOTOS.filter((p) => p.album === albumKey) : [];

  const copyBibtex = async (id: string, bibtex: string) => {
    try {
      await navigator.clipboard.writeText(bibtex);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-end bg-black/70 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="at-contact-enter relative flex h-full w-full max-w-3xl flex-col border-l border-white/15 bg-[#04090e]/94 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer top bar */}
        <div className="flex items-center justify-between border-b border-white/12 px-6 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_10px_#00ffff]" />
            <span className="font-hud text-xs tracking-[0.2em] text-cyan-200/90 uppercase">
              {drawer.kind === 'publications'
                ? lang === 'zh'
                  ? '论文与专利档案 · 12 PAPERS + 2 PATENTS'
                  : 'PUBLICATIONS & PATENTS ARCHIVE'
                : drawer.kind === 'album-nanbei'
                  ? lang === 'zh'
                    ? '南北湖春日骑行与露营 · 2026.04.19'
                    : 'NANBEI LAKE SPRING OUTING · 2026.04.19'
                  : drawer.kind === 'album-nanjing'
                    ? lang === 'zh'
                      ? '南京多相流学术年会 · 2026'
                      : 'NANJING CSET MULTIPHASE CONFERENCE · 2026'
                    : drawer.kind === 'ai'
                      ? lang === 'zh'
                        ? 'THE TEAM · 奇迹小组自研科研 AI'
                        : 'THE TEAM · MULTI-AGENT LAB WORKBENCH'
                      : lang === 'zh'
                        ? '核心科研方向 · 光热辐射计量'
                        : 'OPTICAL & RADIATIVE METROLOGY RESEARCH'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/5 text-slate-200 transition hover:border-cyan-300/60 hover:text-white"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable drawer content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
          {drawer.kind === 'publications' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { k: 'all', zh: '全部 (12)', en: 'ALL (12)' },
                      { k: 'flame', zh: '光场火焰', en: 'FLAME LF' },
                      { k: 'infrared', zh: '红外热辐射', en: 'INFRARED' },
                      { k: 'spectroscopy', zh: '激光光谱', en: 'SPECTROSCOPY' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.k}
                      type="button"
                      onClick={() => setPubCat(tab.k)}
                      className="cursor-pointer rounded-full border px-3 py-1 font-hud text-[11px] tracking-[0.14em] uppercase transition"
                      style={{
                        borderColor:
                          pubCat === tab.k ? 'rgba(0,255,255,0.7)' : 'rgba(255,255,255,0.16)',
                        backgroundColor:
                          pubCat === tab.k ? 'rgba(0,255,255,0.14)' : 'rgba(255,255,255,0.03)',
                        color: pubCat === tab.k ? '#ffffff' : '#9fb0bd',
                      }}
                    >
                      {lang === 'zh' ? tab.zh : tab.en}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={pubQuery}
                  onChange={(e) => setPubQuery(e.target.value)}
                  placeholder={lang === 'zh' ? '筛选关键词 / 期刊 / 年份...' : 'Filter venue / year / topic...'}
                  className="w-full rounded-full border border-white/20 bg-black/50 px-3.5 py-1.5 font-hud text-xs text-white placeholder-slate-400 focus:border-cyan-300/70 focus:outline-none sm:w-56"
                />
              </div>

              <div className="divide-y divide-white/10">
                {filteredPubs.map((pub) => (
                  <article key={pub.id} className="py-5 first:pt-1">
                    <div className="flex flex-wrap items-center gap-2 font-hud text-[11px] tracking-[0.12em] text-cyan-300/85">
                      <span>{pub.year}</span>
                      <span className="text-white/30">/</span>
                      <span>{pub.venueShort}</span>
                      <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">
                        {lang === 'zh' ? pub.tagZh : pub.tagEn}
                      </span>
                    </div>
                    <h4 className="mt-2 font-tech text-base font-semibold leading-snug text-white sm:text-lg">
                      {pub.title}
                    </h4>
                    <p className="mt-1.5 font-hud text-[11px] text-slate-400">
                      {pub.authors.join(', ')} · {pub.venue}, {pub.volumePages}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300/90 sm:text-[13px]">
                      {lang === 'zh' ? pub.highlightZh : pub.highlightEn}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <a
                        href={`https://doi.org/${pub.doi}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 font-hud text-[11px] text-cyan-200 transition hover:border-cyan-300/70 hover:text-white"
                      >
                        <span>DOI: {pub.doi}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => copyBibtex(pub.id, pub.bibtex)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 font-hud text-[11px] text-slate-300 transition hover:border-white/40 hover:text-white"
                      >
                        {copiedId === pub.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span>{lang === 'zh' ? '已复制 BibTeX' : 'COPIED'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>BIBTEX</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Invention Patents */}
              <div className="border-t border-white/15 pt-6">
                <h5 className="font-hud text-xs tracking-[0.2em] text-cyan-200/85 uppercase">
                  {lang === 'zh' ? '发明专利 · INVENTION PATENTS (2)' : 'INVENTION PATENTS (2)'}
                </h5>
                <div className="mt-4 space-y-4">
                  {PATENTS.map((pat) => (
                    <div
                      key={pat.id}
                      className="rounded-xl border border-white/12 bg-white/[0.03] p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2 font-hud text-[11px] text-cyan-300">
                        <span>{pat.number}</span>
                        <span className="text-white/30">·</span>
                        <span>{pat.date}</span>
                      </div>
                      <p className="mt-1.5 font-tech text-sm font-medium text-white">
                        {lang === 'zh' ? pat.titleZh : pat.titleEn}
                      </p>
                      <p className="mt-1 font-hud text-[11px] text-slate-400">
                        {lang === 'zh'
                          ? `${pat.inventorsZh} · ${pat.applicantZh}`
                          : `${pat.inventorsEn} · ${pat.applicantEn}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {albumKey && (
            <div className="space-y-6">
              <div>
                <h3 className="font-tech text-2xl font-semibold text-white">
                  {lang === 'zh' ? LAB_ALBUMS[albumKey].titleZh : LAB_ALBUMS[albumKey].titleEn}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {lang === 'zh' ? LAB_ALBUMS[albumKey].blurbZh : LAB_ALBUMS[albumKey].blurbEn}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {albumPhotos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group relative cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-black/50 text-left transition hover:border-cyan-300/60"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={photo.thumb}
                        alt={lang === 'zh' ? photo.altZh : photo.altEn}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3">
                      <p className="text-xs leading-relaxed text-slate-200">
                        {lang === 'zh' ? photo.storyZh : photo.storyEn}
                      </p>
                      <p className="mt-1 font-hud text-[10px] tracking-[0.14em] text-cyan-300/75 uppercase">
                        {photo.date} · {lang === 'zh' ? photo.locationZh : photo.locationEn}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {drawer.kind === 'research' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-white/12 bg-gradient-to-br from-orange-500/12 via-black/40 to-cyan-500/10 p-6">
                <span className="font-hud text-[11px] tracking-[0.2em] text-orange-300 uppercase">
                  01 · 3D FLAME LIGHT-FIELD TOMOGRAPHY
                </span>
                <h3 className="mt-2 font-tech text-2xl font-semibold text-white">
                  {lang === 'zh' ? '受限空间三维火焰光场实时层析测温' : 'Online 3D Flame Thermometry via Light-Field Imaging'}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {lang === 'zh'
                    ? '通过单台微透镜光场相机在单次曝光内获取燃烧室多视角辐射信息，耦合壁面 BRDF 反射、石英窗透射以及零碰撞反向蒙特卡洛正演，发展了 SURKF、K-MAP 与物理引导状态自适应 KalmanNet 等算法，实现 ~21 ms/步的在线三维温度重构与体素级不确定度量化。'
                    : 'Capturing single-exposure multi-angle radiance inside confined combustors with wall-BRDF and window-transmittance physics, driving SURKF, K-MAP, and physics-informed KalmanNet at ~21 ms/step with voxel-level uncertainty.'}
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-gradient-to-br from-cyan-500/12 via-black/40 to-indigo-500/12 p-6">
                <span className="font-hud text-[11px] tracking-[0.2em] text-cyan-300 uppercase">
                  02 · SPACEBORNE INFRARED RADIOMETRY
                </span>
                <h3 className="mt-2 font-tech text-2xl font-semibold text-white">
                  {lang === 'zh' ? '星载黑体红外辐射特性校正与溯源定标' : 'Spaceborne Blackbody Infrared Calibration & Correction'}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {lang === 'zh'
                    ? '针对星载红外定标黑体腔内复杂的非等温温度梯度，提出基于辐射分布因子的温变源项解耦方法（SD-RDF），在 8–16 μm 长波红外波段将有效发射率校正精度提升 4–8 倍，误差压低至 0.04% 以内（发表于 IEEE TGRS 2026）。'
                    : 'Proposing Source-Term Decoupling via Radiation Distribution Factors (SD-RDF) for non-isothermal spaceborne blackbody cavities, achieving 4–8× higher correction accuracy (< 0.04% error across 8–16 μm, IEEE TGRS 2026).'}
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-6">
                <span className="font-hud text-[11px] tracking-[0.2em] text-violet-300 uppercase">
                  03 · LASER ABSORPTION & DEFLECTION SPECTROSCOPY
                </span>
                <h3 className="mt-2 font-tech text-xl font-semibold text-white">
                  {lang === 'zh' ? '多光谱激光吸收偏折与多物理量场联合反演' : 'Nonlinear Multispectral Absorption & Deflection Tomography'}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {lang === 'zh'
                    ? '在稀疏光路与强折射率梯度条件下，结合拓扑演化、高斯参数化水平集与贝叶斯多先验估计，同步高精度成像火焰温度与组分浓度分布（Combustion and Flame, Fuel, Applied Thermal Engineering）。'
                    : 'Joint temperature and species concentration reconstruction under sparse optical access using topology evolution, Gaussian level sets, and Bayesian MAP regularization.'}
                </p>
              </div>
            </div>
          )}

          {drawer.kind === 'ai' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-fuchsia-500/12 via-black/45 to-cyan-500/14 p-6">
                <span className="font-hud text-[11px] tracking-[0.2em] text-cyan-300 uppercase">
                  IN-HOUSE RESEARCH INFRASTRUCTURE
                </span>
                <h3 className="mt-2 font-tech text-2xl font-semibold text-white">
                  {lang === 'zh' ? '奇迹小组（The Team）· 多模型科研工作台' : 'The Team · Multi-Model Lab Research Studio'}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {lang === 'zh'
                    ? '科研不止做实验和写公式——我们也把日常仿真、论文文献检索和集群算力调度做成了自己的工具链。奇迹小组把 Claude、Gemini、Codex 三家前沿模型放进同一个共享工作区，内置官方多源文献 API 检索与跨机分布式算力桥（支持 Windows 任务管理器风监控与实验室 GPU / MATLAB 后台夜跑）。'
                    : 'Built in-house to accelerate our own simulations and papers: uniting Claude, Gemini, and Codex inside one shared research workspace with multi-publisher literature APIs and a distributed campus GPU/MATLAB Compute Bridge.'}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {['CLAUDE × GEMINI × CODEX', 'COMPUTE BRIDGE', 'NAS SYNC', 'LITERATURE APIs'].map(
                    (tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/20 bg-black/40 px-3 py-1 font-hud text-[10px] tracking-[0.16em] text-cyan-200"
                      >
                        {tag}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen photo lightbox */}
      {albumKey && lightboxIndex !== null && albumPhotos[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-lg"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxIndex(null);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((lightboxIndex - 1 + albumPhotos.length) % albumPhotos.length);
            }}
            className="absolute left-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:border-cyan-300"
            aria-label="Previous photo"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <figure
            className="flex max-h-[90vh] max-w-4xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={albumPhotos[lightboxIndex].src}
              alt={
                lang === 'zh'
                  ? albumPhotos[lightboxIndex].altZh
                  : albumPhotos[lightboxIndex].altEn
              }
              className="max-h-[78vh] w-auto rounded-xl border border-white/15 object-contain shadow-2xl"
            />
            <figcaption className="mt-4 text-center text-sm text-slate-200">
              {lang === 'zh'
                ? albumPhotos[lightboxIndex].storyZh
                : albumPhotos[lightboxIndex].storyEn}
              <span className="ml-3 font-hud text-xs text-cyan-300/80">
                {lightboxIndex + 1} / {albumPhotos.length}
              </span>
            </figcaption>
          </figure>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((lightboxIndex + 1) % albumPhotos.length);
            }}
            className="absolute right-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:border-cyan-300"
            aria-label="Next photo"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
