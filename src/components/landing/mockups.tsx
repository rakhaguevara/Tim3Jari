import type { ReactNode } from "react";
import {
  ArrowUpRight, Bell, CalendarCheck, CalendarDays, Check, FileText, Gauge as GaugeIcon,
  ListChecks, ListTodo, MessageCircle, Plus, Radio, Search, Settings, ChevronDown,
  Wallet, ClipboardCheck, Clock, Play, BriefcaseBusiness,
} from "lucide-react";
import { Bar, Gauge, Logo, Ring, BrowserFrame, cx, APP } from "./ui";
import Link from "next/link";

const TABS = ["Ringkasan", "Kalender", "Tugas", "Beban", "Impor", "Profil"];
const RAIL = [Plus, ListChecks, CalendarCheck, GaugeIcon, Settings];

const Chip = ({ children, on }: { children: ReactNode; on?: boolean }) => (
  <span className={cx("rounded-full px-5 py-2.5 text-[16px] md:text-[18px]", on ? "bg-[#111] text-white" : "text-[#222]")}>{children}</span>
);

/** Kerangka dasbor: dipakai di hero dan di bagian dasbor. */
export function DashShell({ active, name = "Dina", sub, children, className }: { active: string; name?: string; sub: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx("ld-panel relative rounded-[32px] p-4 sm:p-6 lg:rounded-[64px] lg:p-[44px]", className)}>
      <div className="flex items-center gap-3">
        <Logo className="text-[20px] md:text-[26px]" />
        <nav className="ml-6 hidden gap-1.5 xl:flex" aria-hidden="true">
          {TABS.map((t) => (
            <span key={t} className={cx("rounded-full px-[26px] py-[16px] text-[18px] leading-none", t === active ? "bg-[#111] text-white" : "bg-white")}>{t}</span>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3" aria-hidden="true">
          <span className="hidden h-[60px] w-[290px] items-center gap-3 rounded-full bg-white px-5 text-[18px] md:flex"><Search size={22} strokeWidth={1.5} />Cari kegiatan</span>
          <span className="grid size-11 place-items-center rounded-full bg-white md:size-[60px]"><Bell size={22} strokeWidth={1.5} /></span>
          <span className="grid size-11 place-items-center rounded-full bg-[#cfe0ff] text-[18px] font-semibold md:size-[60px]">{name[0]}</span>
        </div>
      </div>
      <div className="relative mt-6 lg:mt-8 lg:pl-[132px]">
        <div className="absolute left-0 top-[72px] hidden flex-col gap-2.5 lg:flex" aria-hidden="true">
          {RAIL.map((I, i) => (
            <span key={i} className="grid size-[52px] place-items-center rounded-full bg-white"><I size={22} strokeWidth={1.5} /></span>
          ))}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[24px] font-medium tracking-[-0.03em] md:text-[34px]">Hai {name}, Selamat Datang Kembali!</p>
            <p className="mt-1 text-[16px] text-[#333] md:text-[20px]">{sub}</p>
          </div>
          <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
            <span className="flex h-[62px] items-center gap-6 rounded-full bg-white px-6 text-[18px]">Semua Kategori <ChevronDown size={22} strokeWidth={1.5} /></span>
            <Chip on>Hari Ini</Chip><Chip>Pekan</Chip><Chip>Bulan</Chip>
          </div>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx("ld-card rounded-[32px] p-6 md:p-8", className)}>{children}</div>
);
const Lbl = ({ icon: I, children }: { icon: typeof Wallet; children: ReactNode }) => (
  <div className="flex items-center gap-3 text-[17px] text-[#444]"><I size={22} strokeWidth={1.5} />{children}</div>
);

function BarChart({ h = 200 }: { h?: number }) {
  const vals = [38, 52, 74, 65, 48, 30, 22];
  return (
    <div className="relative mt-2" style={{ height: h }} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="absolute inset-x-8 border-t border-dashed border-[#d9dde4]" style={{ top: `${i * 38}%` }}>
          <span className="absolute -left-8 -top-2.5 text-[14px] text-[#555]">{100 - i * 25}</span>
        </div>
      ))}
      <div className="absolute inset-x-8 bottom-0 flex h-full items-end justify-around gap-3">
        {vals.map((v, i) => (
          <div key={i} className={cx("w-full max-w-[56px] rounded-t-[3px]", i === 2 ? "bg-[linear-gradient(180deg,#a6ff1f,#0057ff)]" : "bg-[#e9edf3]")} style={{ height: `${v}%` }} />
        ))}
      </div>
    </div>
  );
}

export function HeroDash() {
  return (
    <DashShell active="Ringkasan" sub={<>pekan ini kamu punya 14 kegiatan, skor beban <b className="font-medium text-[#0057ff]">68 dari 100</b></>}>
      <div className="grid gap-5 lg:grid-cols-[410px_1fr_330px]">
        <div className="ld-art relative hidden min-h-[420px] overflow-hidden rounded-[32px] lg:block">
          <div className="absolute inset-x-5 bottom-5 rounded-[24px] bg-white/80 p-5 backdrop-blur-md">
            <p className="text-[14px] text-[#444]">Rabu, 3 Des</p>
            <p className="text-[22px] font-medium tracking-[-0.03em]">Hari Padat · skor 65</p>
            <div className="mt-3 h-2 rounded-full bg-[#e3e7ee]"><div className="ld-bar h-full w-[65%] rounded-full" /></div>
          </div>
        </div>
        <Card>
          <p className="text-[22px] font-medium tracking-[-0.02em]">Statistik Beban</p>
          <div className="mt-4 flex gap-3 text-[17px]"><span className="rounded-full border border-[#e6e9ef] bg-white px-4 py-2">Perlu Dicek</span><span className="rounded-full border border-[#e6e9ef] bg-white px-4 py-2">Pekan Teringan</span></div>
          <div className="mt-5 flex items-center gap-4 rounded-[24px] bg-white p-4">
            <span className="grid size-[52px] place-items-center rounded-full border border-[#e6e9ef]"><GaugeIcon size={24} strokeWidth={1.5} /></span>
            <div className="flex-1"><span className="text-[40px] font-medium leading-none tracking-[-0.03em]">68</span><span className="ml-3 whitespace-nowrap rounded-full bg-[#a6ff1f] px-3 py-1 text-[15px]">+5 poin</span><p className="mt-1 text-[15px] text-[#444]">Skor beban pekan ini</p></div>
            <span className="grid size-11 place-items-center rounded-full border border-[#e6e9ef]"><ArrowUpRight size={20} strokeWidth={1.5} /></span>
          </div>
          <BarChart />
        </Card>
        <div className="grid gap-5">
          <Card className="!p-6">
            <Lbl icon={Clock}>Rata-rata Harian</Lbl>
            <p className="mt-2 text-[40px] font-medium tracking-[-0.03em]">4,2 jam</p>
            <p className="text-[15px] text-[#444]">0,4 jam lebih ringan dari pekan lalu</p>
            <svg viewBox="0 0 280 90" className="mt-3 w-full" aria-hidden="true"><path d="M2 55 C40 30 70 62 110 44 S170 16 200 30 S250 22 278 18" fill="none" stroke="#0057ff" strokeWidth="2.4" /><circle cx="178" cy="26" r="5" fill="#0057ff" stroke="#fff" strokeWidth="2" /><line x1="178" y1="26" x2="178" y2="80" stroke="#222" strokeWidth="1.5" /></svg>
            <div className="flex justify-between text-[14px] text-[#555]"><span>Sen</span><span>Min</span></div>
          </Card>
          <Card className="!p-6"><Lbl icon={ClipboardCheck}>Total Jam Terjadwal</Lbl><p className="mt-2 text-[40px] font-medium tracking-[-0.03em]">29,5 jam</p></Card>
        </div>
      </div>
      <Link href={APP} aria-label="Buka demo aplikasi" className="absolute left-1/2 top-[56%] z-10 hidden size-[130px] -translate-x-1/2 place-items-center rounded-full border-2 border-[#4f8bff] bg-white shadow-[0_20px_50px_rgba(0,60,255,0.2)] lg:grid">
        <Play size={44} className="fill-[#0057ff] text-[#0057ff]" strokeWidth={1.5} />
      </Link>
    </DashShell>
  );
}

export function FullDash() {
  return (
    <DashShell active="Beban" sub={<>pekan ini kamu sudah memakai <b className="font-medium text-[#0057ff]">28,5 jam</b> dari kapasitas</>}>
      <div className="ld-fade grid gap-5 lg:h-[400px] lg:grid-cols-[330px_1fr_390px] lg:overflow-hidden">
        <div className="grid gap-5">
          <Card className="!p-6">
            <Lbl icon={Wallet}>Kapasitas Terpakai</Lbl>
            <div className="mt-4 flex justify-between text-[17px]"><span><b className="font-medium">28,5 jam</b><br /><span className="text-[14px] text-[#555]">Pekan ini</span></span><span className="text-right"><b className="font-medium">24,0 jam</b><br /><span className="text-[14px] text-[#555]">Pekan lalu</span></span></div>
            <div className="mt-4"><Gauge pct={76} label="Terpakai" /></div>
          </Card>
          <Card className="!p-6"><Lbl icon={Clock}>Rata-rata Harian</Lbl><p className="mt-2 text-[34px] font-medium">4,2 jam</p></Card>
        </div>
        <div className="grid gap-5">
          <Card className="!p-6">
            <p className="text-[22px] font-medium tracking-[-0.02em]">Target belajar mandiri 12 jam</p>
            <div className="mt-4 h-6 rounded-[3px] bg-[#ececec]"><div className="ld-bar h-full w-[72%]" /></div>
            <p className="mt-3 text-[16px] text-[#444]">3,5 jam lagi</p>
          </Card>
          <Card className="!p-6">
            <p className="text-[22px] font-medium tracking-[-0.02em]">Statistik Beban Harian</p>
            <div className="mt-4 flex gap-3 text-[17px]"><span className="rounded-full bg-white px-4 py-2">Perlu Dicek</span><span className="rounded-full bg-white px-4 py-2">Pekan Teringan</span></div>
          </Card>
        </div>
        <div className="grid gap-5">
          <Card className="!p-6"><Lbl icon={GaugeIcon}>Skor Beban Pekan</Lbl><p className="mt-2 text-[44px] font-medium tracking-[-0.03em]">68</p><p className="text-[16px] text-[#444]"><span className="text-[#0057ff]">+5 poin</span> dari pekan lalu</p></Card>
          <Card className="!p-6"><Lbl icon={ClipboardCheck}>Kegiatan Terlaksana</Lbl><p className="mt-2 text-[44px] font-medium tracking-[-0.03em] text-[#555]">89%</p><p className="text-[16px] text-[#0057ff]/60">+5% dari pekan lalu</p></Card>
        </div>
      </div>
    </DashShell>
  );
}

/* ---------- Tiga sorotan fitur ---------- */

export function PersonaFrame() {
  return (
    <BrowserFrame>
      <div className="flex gap-4">
        <div className="ld-art size-[84px] shrink-0 rounded-[14px] md:size-[108px]" />
        <div className="pt-1">
          <span className="rounded-full border border-[#0057ff] px-3 py-0.5 text-[14px] text-[#0057ff]">Padat</span>
          <p className="mt-1 text-[22px] font-medium tracking-[-0.03em] md:text-[26px]">Pekan Ujian Tengah Semester</p>
          <p className="mt-1 flex items-center gap-2 text-[15px] text-[#333]"><CalendarDays size={18} strokeWidth={1.5} />6 kegiatan · 21,5 jam</p>
        </div>
      </div>
      <p className="mt-6 text-[22px] font-medium tracking-[-0.03em]">Ringkasan</p>
      <div className="mt-4 flex justify-between"><Ring pct={68} value="68" label="Skor beban" /><Ring pct={76} value="76%" label="Kapasitas" /><Ring pct={89} value="89%" label="Terlaksana" /></div>
      <div className="mt-5 grid gap-3">
        <Bar label="Kuliah" value="21 jam" pct={75} className="h-[40px] bg-[#f4f4f4]" />
        <Bar label="Organisasi" value="9 jam" pct={42} className="h-[40px] bg-[#f4f4f4]" />
        <Bar label="Tugas" value="6 jam" pct={28} className="h-[40px] bg-[#f4f4f4]" />
      </div>
    </BrowserFrame>
  );
}

export function WorkFrame() {
  return (
    <BrowserFrame>
      <div className="ld-line flex items-center gap-4 rounded-[20px] p-4">
        <span className="grid size-[56px] place-items-center rounded-[14px] bg-[#f3f6fb]"><BriefcaseBusiness size={26} strokeWidth={1.5} /></span>
        <div><p className="flex items-center gap-2 text-[24px] font-medium tracking-[-0.03em]">Shift Barista <Check size={20} className="rounded-full bg-[#1fc16b] p-0.5 text-white" /><span className="rounded-full border border-[#0057ff] px-2.5 py-0.5 text-[13px] font-normal tracking-normal text-[#0057ff]">Terkonfirmasi</span></p><p className="text-[15px] text-[#333]">Kedai Kopi Utara · 16.00–21.00</p></div>
      </div>
      <p className="mt-6 text-[24px] font-medium tracking-[-0.03em]">Beban Hari Ini</p>
      <div className="mt-3 grid gap-3"><Bar label="Longgar" value="30%" pct={30} /><Bar label="Terpakai" value="70%" pct={70} /></div>
      <p className="mt-6 text-[24px] font-medium tracking-[-0.03em]">Tren Beban Pekan Ini</p>
      <svg viewBox="0 0 490 220" className="mt-2 w-full" aria-hidden="true">
        <defs><linearGradient id="wbar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a6ff1f" /><stop offset=".45" stopColor="#0057ff" /><stop offset="1" stopColor="#0057ff" /></linearGradient><linearGradient id="wsoft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a6ff1f" /><stop offset="1" stopColor="#fff" /></linearGradient></defs>
        <rect x="0" y="95" width="105" height="125" fill="url(#wsoft)" /><rect x="125" y="0" width="115" height="220" fill="url(#wbar)" /><rect x="260" y="95" width="105" height="125" fill="url(#wsoft)" /><rect x="385" y="30" width="105" height="190" fill="url(#wbar)" />
        <polyline points="0,215 100,100 170,5 265,110 330,60 395,20 440,48 490,38" fill="none" stroke="#e8761a" strokeWidth="2.4" />
        <polyline points="170,5 265,110 330,60 395,20" fill="none" stroke="#7a3dd8" strokeWidth="2.4" />
      </svg>
    </BrowserFrame>
  );
}

export function DecisionFrame() {
  const alt = [["Kamis 16.00", "Skor 54", 54], ["Jumat 15.00", "Skor 48", 48], ["Sabtu 10.00", "Skor 41", 41]] as const;
  return (
    <BrowserFrame>
      <p className="text-[24px] font-medium tracking-[-0.03em]">Kartu Keputusan</p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[["Bentrok keras", "0", CalendarCheck], ["Bentrok lunak", "1", Clock], ["Slot alternatif", "3", ListTodo]].map(([l, v, I]) => {
          const Ic = I as typeof Clock;
          return <div key={l as string} className="ld-line flex items-center gap-2.5 rounded-[16px] p-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#ffe9b8]"><Ic size={17} strokeWidth={1.75} /></span><span className="text-[13px] leading-tight text-[#333]">{l as string}<br /><span className="text-[22px] font-medium text-[#111]">{v as string}</span></span></div>;
        })}
      </div>
      <div className="ld-line mt-5 flex items-center gap-3 rounded-[16px] p-4">
        <span className="grid size-12 place-items-center rounded-full bg-[#dfe9ff] text-[17px] font-medium">Rab</span>
        <div className="flex-1"><p className="text-[19px] font-medium">Latihan UKM Robotika</p><p className="text-[14px] text-[#333]">Rabu 16.00 · bisa dengan syarat</p></div>
        <span className="rounded-[10px] border border-[#0057ff] px-3 py-1.5 text-[15px] text-[#0057ff]">Lihat opsi</span>
      </div>
      <div className="mt-6 grid gap-5">
        {alt.map(([d, s, p]) => (
          <div key={d} className="flex items-center gap-4"><span className="grid size-[52px] shrink-0 place-items-center rounded-full bg-[#eef1f6] text-[14px]">{d.slice(0, 3)}</span>
            <div className="relative flex h-[46px] flex-1 items-center overflow-hidden rounded-[3px] bg-[#eee] text-[18px]"><div className="ld-bar flex h-full items-center px-4 text-white" style={{ width: `${p + 20}%` }}>{d}</div><span className="absolute right-4">{s}</span></div></div>
        ))}
      </div>
    </BrowserFrame>
  );
}

/* ---------- Tiga ilustrasi bagian "tentang" ---------- */

const Orb = ({ icon: I, className }: { icon: typeof Plus; className: string }) => (
  <span className={cx("absolute grid place-items-center rounded-full bg-white shadow-[0_8px_24px_rgba(20,40,90,0.1)]", className)}><I strokeWidth={1.5} className="size-1/2" /></span>
);
const Tag = ({ icon: I, children }: { icon: typeof Plus; children: ReactNode }) => (
  <span className="ld-line inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] text-[#0057ff]"><I size={14} strokeWidth={1.75} />{children}</span>
);

export function AboutArt({ n }: { n: 0 | 1 | 2 }) {
  return (
    <div className="ld-dots relative h-[260px] overflow-hidden rounded-[32px] md:h-[290px]" aria-hidden="true">
      {n === 0 && (
        <>
          <div className="absolute left-1/2 top-[34%] size-[300px] -translate-x-1/2 rounded-full bg-white/80 shadow-[inset_0_0_0_1px_#eef1f6]" />
          <svg className="absolute inset-0 size-full" viewBox="0 0 490 290" fill="none"><path d="M110 218 L150 130 M365 120 L330 218 M170 235 L320 235" stroke="#0057ff" strokeWidth="1.2" strokeDasharray="2 6" /></svg>
          <Orb icon={MessageCircle} className="left-[28%] top-[14%] size-[76px]" />
          <Orb icon={CalendarDays} className="right-[26%] top-[8%] size-[84px]" />
          <Orb icon={FileText} className="left-[12%] top-[56%] size-[70px]" />
          <Orb icon={ListChecks} className="right-[10%] top-[48%] size-[76px]" />
          <span className="absolute bottom-[10%] left-1/2 -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,#0057ff,#2fae7a)] px-6 py-2.5 text-[18px] text-white">Jadwalmu</span>
        </>
      )}
      {n === 1 && (
        <div className="absolute inset-4 rounded-[24px] bg-white/90 p-5">
          <Tag icon={Radio}>Asisten Jadwal</Tag>
          <p className="mt-4 text-[17px]">Apa yang ingin kamu jadwalkan?</p>
          <p className="mt-3 truncate rounded-full border border-[#dfe4ec] px-5 py-3 text-[16px]">Rapat UKM Selasa jam 7 malam, 2 jam</p>
          <span className="mt-4 inline-block rounded-full bg-[linear-gradient(90deg,#0057ff,#2fae7a)] px-6 py-2.5 text-[17px] text-white">Susun draf</span>
        </div>
      )}
      {n === 2 && (
        <div className="absolute inset-4 rounded-[24px] bg-white/90 p-5">
          <Tag icon={Radio}>Otomatisasi</Tag>
          <div className="mt-5 h-3.5 rounded-full bg-[linear-gradient(90deg,#2fae7a,#0057ff)]" /><div className="mt-3 h-3.5 w-[42%] rounded-full bg-[#ececec]" />
          <div className="mt-7 flex items-center justify-between">
            <span className="grid size-[72px] place-items-center rounded-full border border-[#0057ff]/40"><ListTodo size={30} strokeWidth={1.5} /></span>
            <span className="text-2xl">→</span>
            <span className="grid size-[84px] place-items-center rounded-full bg-[#111] text-white"><Radio size={34} strokeWidth={1.5} /></span>
            <span className="text-2xl">→</span>
            <span className="grid size-[72px] place-items-center rounded-full border border-[#0057ff]/40"><CalendarCheck size={30} strokeWidth={1.5} /></span>
          </div>
        </div>
      )}
    </div>
  );
}

