import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export const APP = "/app";
export const cx = (...c: Array<string | false | null | undefined>) =>
  c.filter(Boolean).join(" ");

export function Burst({ size = 30 }: { size?: number }) {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 0.6 : 1;
    const a = (Math.PI * i) / 12;
    return `${(50 + 50 * r * Math.sin(a)).toFixed(1)},${(50 - 50 * r * Math.cos(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <polygon points={pts} fill="currentColor" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5 font-semibold tracking-[-0.03em]", className)}>
      <Burst />
      Penjadwal
    </span>
  );
}

export function Badge({ icon: Icon, children, className }: { icon: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cx("ld-badge inline-flex h-11 items-center gap-2.5 rounded-full pl-2 pr-4 text-[16px] md:h-[58px] md:pl-[10px] md:pr-5 md:text-[22px]", className)}>
      <span className="grid size-7 place-items-center rounded-full bg-[#a6ff1f] md:size-10">
        <Icon className="size-4 md:size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      {children}
    </span>
  );
}

const VARIANT = {
  dark: "bg-[#111] text-white",
  light: "bg-white text-[#111]",
  lime: "bg-[#a6ff1f] text-[#111]",
  ghost: "border border-white/45 bg-white/15 text-white/75 backdrop-blur-sm",
};
const SIZE = {
  md: "h-12 px-6 text-base md:h-[68px] md:px-8 md:text-[20px]",
  lg: "h-14 px-7 text-lg md:h-[85px] md:px-9 md:text-[22px]",
};

export function Btn({ href = APP, variant = "dark", size = "lg", className, children }: { href?: string; variant?: keyof typeof VARIANT; size?: keyof typeof SIZE; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cx("inline-flex items-center justify-center gap-3 whitespace-nowrap rounded-full font-medium transition-transform duration-200 hover:-translate-y-0.5", VARIANT[variant], SIZE[size], className)}>
      {children}
    </Link>
  );
}

export function H2({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cx("text-[36px] leading-[1.2] md:text-[52px] xl:text-[64px] xl:leading-[80px]", className)}>{children}</h2>;
}

/** Jendela peramban bertitik; isi terpotong di bawah seperti pada acuan. */
export function BrowserFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("ld-dots relative h-[440px] w-full max-w-[585px] overflow-hidden rounded-[40px] px-5 pt-8 md:h-[682px] md:rounded-[48px] md:px-[27px] md:pt-[42px]", className)}>
      <div className="h-full rounded-t-[28px] border border-b-0 border-[#e8ecf2] bg-white/95 px-5 pt-3 md:rounded-t-[36px] md:px-[21px]">
        <div className="flex items-center gap-1.5">
          {["#f25a50", "#f5b73b", "#30c254"].map((c) => (
            <span key={c} className="size-[9px] rounded-full" style={{ background: c }} />
          ))}
          <span className="mx-auto w-[34%] translate-x-[-20%] rounded-full bg-[#f3f5f8] py-1 text-center text-[13px] text-[#333]">penjadwal.app</span>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Bar({ label, value, pct, className }: { label: string; value: string; pct: number; className?: string }) {
  return (
    <div className={cx("relative flex h-[46px] items-center overflow-hidden rounded-[3px] bg-[#eee] text-[18px]", className)}>
      <div className="ld-bar flex h-full items-center px-5 font-medium text-white" style={{ width: `${pct}%` }}>
        <span className="whitespace-nowrap">{label}</span>
      </div>
      <span className="absolute right-5 text-[#111]">{value}</span>
    </div>
  );
}

export function Ring({ pct, value, label }: { pct: number; value: string; label: string }) {
  const id = `r${label.replace(/\W/g, "")}`;
  return (
    <div className="relative size-[100px] md:size-[140px]">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a6ff1f" />
            <stop offset="1" stopColor="#0057ff" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="47" fill="none" stroke="#e6e8ec" strokeWidth="2.4" />
        <circle cx="50" cy="50" r="47" fill="none" stroke={`url(#${id})`} strokeWidth="3.4" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-[20px] font-medium leading-none md:text-[26px]">{value}</span>
        <span className="mt-1 text-[11px] text-[#555] md:text-[13px]">{label}</span>
      </div>
    </div>
  );
}

export function Gauge({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="relative mx-auto w-full max-w-[280px]">
      <svg viewBox="0 0 260 140" className="w-full">
        <defs>
          <linearGradient id="gauge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#a6ff1f" />
            <stop offset="0.55" stopColor="#3a8f9a" />
            <stop offset="1" stopColor="#0057ff" />
          </linearGradient>
        </defs>
        <path d="M30 130 A100 100 0 0 1 230 130" fill="none" stroke="#e8e8ea" strokeWidth="10" strokeLinecap="round" />
        <path d="M30 130 A100 100 0 0 1 230 130" fill="none" stroke="url(#gauge)" strokeWidth="10" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="text-[34px] font-medium leading-none">{pct}%</div>
        <div className="mt-1 text-[14px] text-[#555]">{label}</div>
      </div>
    </div>
  );
}
