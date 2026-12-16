import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ExternalLink, Github } from 'lucide-react';

interface ContactOverlayProps {
  open: boolean;
  lang: 'zh' | 'en';
  onClose: () => void;
}

export default function ContactOverlay({ open, lang, onClose }: ContactOverlayProps) {
  const [qrSvg, setQrSvg] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    const url = 'https://lab2.aronkenway.win';
    QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      width: 96,
      color: { dark: '#ffffff', light: '#00000000' },
    })
      .then((svg) => {
        if (mounted) setQrSvg(svg);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!open) return null;

  return (
    <div
      className="at-contact-enter fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#03090e]/78 px-6 py-8 backdrop-blur-[10px] sm:px-12 sm:py-10"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'zh' ? '联系团队与坐标' : 'Contact and Lab Coordinates'}
    >
      {/* Subtle chromatic liquid-shatter radial veil */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(0,255,255,0.09), transparent 52%), radial-gradient(circle at 12% 88%, rgba(20,90,98,0.22), transparent 45%)',
        }}
        aria-hidden="true"
      />

      {/* Top breathing space beneath fixed pill nav */}
      <div className="relative z-10 flex items-center justify-between pt-2">
        <div className="flex items-center gap-2.5 font-hud text-[11px] tracking-[0.2em] text-cyan-200/80 uppercase">
          <img src="/logo.webp" alt="Lab Emblem" className="h-6 w-6 rounded-full" />
          <span>{lang === 'zh' ? '微纳光学结构检测团队' : 'MICRO-NANO OPTICAL INSPECTION'}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="sr-only"
        >
          Close
        </button>
      </div>

      {/* Center Active Theory signature stretched route line */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center">
        <p className="font-hud text-xs tracking-[0.28em] text-cyan-200/85 uppercase">
          {lang === 'zh' ? '✦ 联系与坐标 · CONTACT US ✦' : '✦ CONTACT & BASE ✦'}
        </p>

        <h2
          className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-tech text-3xl font-light tracking-[0.14em] text-white uppercase sm:flex-nowrap sm:text-5xl lg:gap-x-7 lg:text-[4.15rem]"
          style={{
            textShadow: '0 0 36px rgba(126, 249, 255, 0.36)',
          }}
        >
          <span>CJLU</span>
          <span className="font-light text-cyan-200/70">→</span>
          <span>HANGZHOU</span>
          <span className="font-light text-cyan-200/70">→</span>
          <span>XIASHA</span>
        </h2>

        <p className="mt-5 max-w-3xl font-hud text-xs leading-relaxed tracking-[0.14em] text-slate-200/90 uppercase sm:text-[13px]">
          {lang === 'zh'
            ? '微纳光学结构检测团队（光热辐射计量 TEAM） · 中国计量大学 计量测试与仪器学院'
            : 'MICRO-NANO OPTICAL STRUCTURE INSPECTION TEAM (PHOTOTHERMAL & RADIATIVE METROLOGY TEAM) · CHINA JILIANG UNIVERSITY'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <a
            href="https://lab.aronkenway.win"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-400/10 px-4 py-1.5 font-hud text-[11px] tracking-[0.16em] text-cyan-100 uppercase transition hover:border-cyan-200 hover:bg-cyan-400/20"
          >
            <span>
              {lang === 'zh' ? '切换纯白粒子版 (LAB.ARONKENWAY.WIN)' : 'WHITE EDITION (LAB.ARONKENWAY.WIN)'}
            </span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Bottom 3-column Active Theory utility footer */}
      <div className="relative z-10 grid grid-cols-1 items-end gap-6 sm:grid-cols-3">
        {/* Bottom-left links */}
        <div className="space-y-2 font-hud text-[11px] tracking-[0.16em] text-slate-300 uppercase">
          <div className="flex items-center gap-3 pb-1">
            <a
              href="https://github.com/AronKenway/flame-and-field-lab-active"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white/85 transition hover:border-cyan-300 hover:text-cyan-200"
              aria-label="GitHub Repository"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
          <div>
            <span className="text-slate-400">
              {lang === 'zh' ? '团队负责人 · 牛志田 老师' : 'PRINCIPAL INVESTIGATOR · DR. ZHITIAN NIU'}
            </span>
          </div>
          <div>
            <span className="text-slate-400">
              {lang === 'zh' ? '成员单人照 · 正在约拍中' : 'TEAM PORTRAITS · SHOOT SCHEDULED'}
            </span>
          </div>
        </div>

        {/* Bottom-center address / base */}
        <div className="text-left font-hud text-xs tracking-[0.18em] text-white/90 uppercase sm:text-center">
          <p className="underline decoration-white/35 underline-offset-4">
            {lang === 'zh' ? '浙江杭州 · 下沙高教园区' : 'XIASHA CAMPUS · HANGZHOU, CHINA'}
          </p>
          <p className="mt-1.5 text-[10px] tracking-[0.14em] text-slate-400">
            {lang === 'zh' ? '欢迎对光场测温、红外计量与 AI 科研感兴趣的同学加入' : 'OPEN TO COLLABORATIONS & PROSPECTIVE STUDENTS'}
          </p>
        </div>

        {/* Bottom-right genuine scannable QR code [ MOBILE SYNC ] */}
        <div className="flex flex-col items-start sm:items-end">
          {qrSvg && (
            <div
              className="h-24 w-24 rounded-lg border border-white/20 bg-black/45 p-1.5 backdrop-blur-md [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          )}
          <span className="mt-2 font-hud text-[10px] tracking-[0.2em] text-cyan-200/80 uppercase">
            [ MOBILE SYNC ]
          </span>
        </div>
      </div>
    </div>
  );
}
