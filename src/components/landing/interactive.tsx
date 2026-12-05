"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";
import { APP, cx } from "./ui";

export type Faq = { q: string; a: string };
export type Persona = { name: string; meta: string; quote: string; tags: string[] };

export function FaqList({ items }: { items: Faq[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="grid gap-3 md:gap-4">
      {items.map((f, i) => {
        const on = open === i;
        const Chev = on ? ChevronUp : ChevronDown;
        return (
          <div key={f.q} className="rounded-[32px] border border-[#e6e9ef] bg-white/60">
            <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-6 py-6 text-left text-[20px] font-medium tracking-[-0.03em] md:px-[30px] md:text-[26px]">
              {f.q}
              <Chev className="size-6 shrink-0" strokeWidth={1.5} />
            </button>
            {on && <p className="px-6 pb-6 text-[17px] leading-[1.9] text-[#222] md:px-[30px] md:text-[21px]">{f.a}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function PersonaSlider({ items }: { items: Persona[] }) {
  const [i, setI] = useState(0);
  const [two, setTwo] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => { setTwo(mq.matches); setI(0); };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const last = items.length - (two ? 2 : 1);
  const go = (d: number) => setI((v) => Math.min(last, Math.max(0, v + d)));
  return (
    <div>
      <div className="flex gap-3 md:absolute md:right-0 md:top-[-6px]">
        {[-1, 1].map((d) => (
          <button key={d} type="button" onClick={() => go(d)} disabled={d < 0 ? i === 0 : i === last} aria-label={d < 0 ? "Persona sebelumnya" : "Persona berikutnya"}
            className={cx("grid size-14 place-items-center rounded-full border transition-opacity disabled:opacity-40 md:size-[84px]", d > 0 ? "ld-line" : "border-[#e3e6ec] bg-white")}>
            {d < 0 ? <ArrowLeft strokeWidth={1.5} /> : <ArrowRight strokeWidth={1.5} />}
          </button>
        ))}
      </div>
      <div className="mt-10 overflow-hidden md:mt-[70px]">
        <div className="flex gap-6 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [--step:calc(100%+24px)] md:gap-10 md:[--step:calc(50%+20px)]" style={{ transform: `translateX(calc(var(--step) * ${-i}))` }}>
          {items.map((p) => (
            <article key={p.name} className="ld-line grid w-full shrink-0 gap-6 rounded-[48px] p-6 sm:grid-cols-[0.9fr_1fr] md:w-[calc(50%-20px)] md:min-h-[470px] md:p-[32px] md:grid-cols-1 xl:grid-cols-[0.9fr_1fr]">
              <div className="ld-dots flex flex-col justify-between rounded-[32px] p-5">
                <span className="w-fit rounded-full bg-white px-4 py-2 text-[16px]">{p.meta}</span>
                <ul className="my-6 grid gap-2 text-[15px] text-[#333]">{p.tags.map((t) => <li key={t} className="rounded-full bg-white/80 px-3 py-1.5">{t}</li>)}</ul>
                <p className="text-[24px] font-medium tracking-[-0.03em]">{p.name}</p>
              </div>
              <div>
                <svg width="46" height="34" viewBox="0 0 46 34" aria-hidden="true"><defs><linearGradient id="q" x1="0" x2="1"><stop offset="0" stopColor="#a6ff1f" /><stop offset="1" stopColor="#0057ff" /></linearGradient></defs><path d="M0 34V19C0 8 6 1 18 0v7c-5 1-8 4-8 9h8v18H0Zm26 0V19C26 8 32 1 44 0v7c-5 1-8 4-8 9h8v18H26Z" fill="url(#q)" /></svg>
                <p className="mt-6 text-[19px] leading-[2] md:text-[22px]">{p.quote}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="mt-8 flex justify-center gap-2" aria-hidden="true">
        {Array.from({ length: last + 1 }, (_, k) => <span key={k} className={cx("h-2 rounded-full transition-all", k === i ? "w-[30px] bg-[linear-gradient(90deg,#0057ff,#a6ff1f)]" : "w-2 bg-[#e7e9ee]")} />)}
      </div>
    </div>
  );
}

export function AskCard() {
  return (
    <div className="ld-line rounded-[48px] p-6 md:p-8">
      <span className="grid size-[84px] place-items-center rounded-full border border-[#0057ff]/30 bg-white"><MessageCircleQuestion size={36} strokeWidth={1.5} className="text-[#0057ff]" /></span>
      <p className="mt-6 text-[26px] font-medium tracking-[-0.03em]">Masih Ada Pertanyaan?</p>
      <p className="mt-3 text-[19px] leading-[1.9]">Coba langsung dengan data contoh. Tiga persona demo sudah siap, tanpa perlu mendaftar.</p>
      <Link href={APP} className="mt-5 inline-flex items-center gap-2 text-[19px] font-medium text-[#0057ff]">Buka aplikasi <ArrowRight size={20} strokeWidth={1.75} /></Link>
    </div>
  );
}
