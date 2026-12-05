import type { ReactNode } from "react";
import Link from "next/link";
import { Manrope } from "next/font/google";
import {
  CalendarDays, FileText, LayoutDashboard, ListChecks, MessageCircle, Play, Sparkle,
  Star, Users, Layers, Check, CalendarClock,
} from "lucide-react";
import "./landing.css";
import { APP, Badge, Btn, Burst, H2, Logo, cx } from "./ui";
import { AboutArt, DecisionFrame, FullDash, HeroDash, PersonaFrame, WorkFrame } from "./mockups";
import { AskCard, FaqList, PersonaSlider, type Faq, type Persona } from "./interactive";

const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-manrope", display: "swap" });

const Wrap = ({ children, className, id }: { children: ReactNode; className?: string; id?: string }) => (
  <div id={id} className={cx("mx-auto w-full max-w-[1600px] px-5 md:px-10 xl:px-0", className)}>{children}</div>
);
const P = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cx("text-[17px] leading-[1.9] text-[#1c1c1e] md:text-[22px] md:leading-[44px]", className)}>{children}</p>
);

const NAV = [["Beranda", "#top"], ["Fitur", "#fitur"], ["Dasbor", "#dasbor"], ["Mode Pakai", "#mode"], ["Tanya Jawab", "#faq"]];

const SOURCES = [
  [MessageCircle, "Pesan WhatsApp"], [FileText, "Tangkapan Layar KRS"], [CalendarDays, "Berkas .ics"],
  [Sparkle, "Kalimat Biasa"], [ListChecks, "Daftar Tugas"], [CalendarClock, "Input Manual"],
] as const;

const ABOUT = [
  ["Skor Beban Langsung", "Lihat skor beban harian dan mingguan berubah seketika saat kegiatan baru kamu tambahkan."],
  ["Kartu Keputusan", "Setiap kegiatan baru dicek dulu: muat, bisa dengan syarat, atau sebaiknya dipertimbangkan ulang."],
  ["Slot Tugas Otomatis", "Pecah tugas besar jadi sub-tugas, lalu tempatkan ke slot kosong di kalendermu."],
] as const;

const SPOTLIGHTS = [
  { title: "Mahasiswa Aktivis", body: "Kuliah, himpunan, dan UKM sering menumpuk di hari yang sama. Lihat hari mana yang sudah padat, berapa jam kapasitasmu terpakai, dan kegiatan mana yang paling memberatkan, sebelum kamu menjawab ya.", frame: <PersonaFrame /> },
  { title: "Kuliah Sambil Bekerja", body: "Shift kerja, praktikum, dan tugas desain punya jam sendiri-sendiri. Hitungan waktu transit dan jeda istirahat membuat beban hari kerjamu terbaca apa adanya, bukan sekadar jumlah jam.", frame: <WorkFrame /> },
  { title: "Mahasiswa Baru", body: "Ingin ikut UKM tapi belum tahu sanggup atau tidak? Kartu keputusan menunjukkan dampaknya ke jadwalmu, lengkap dengan slot alternatif yang paling ringan, supaya kamu bisa memilih dengan tenang.", frame: <DecisionFrame /> },
];

const MODES = [
  { name: "Mode Dasar", note: "Cocok untuk jadwal yang sudah kamu pegang sendiri.", items: ["Kalender harian dan mingguan", "Skor beban harian dan mingguan", "Deteksi bentrok tiga tingkat", "Input kegiatan manual", "Tetap berjalan saat luring", "Kapasitas harian bisa diatur", "Kartu keputusan berbasis aturan"], rec: false },
  { name: "Mode AI", note: "Untuk jadwal yang datang lewat chat, KRS, dan tugas.", items: ["Susun draf dari kalimat atau pesan WhatsApp", "Baca tangkapan layar KRS", "Impor berkas .ics", "Pecah tugas jadi sub-tugas", "Perkiraan beban organisasi dari teks poster", "Penjelasan hasil simulasi", "Usulan penyesuaian kapasitas", "Memerlukan koneksi internet"], rec: true },
];

const PERSONAS: Persona[] = [
  { name: "Aktivis Berlapis", meta: "Himpunan + UKM", tags: ["Kuliah Basis Data", "Rapat Koordinasi Himpunan", "Praktikum Jaringan"], quote: "Aktif di himpunan dan baru ditawari masuk UKM kedua. Sebelum menjawab, ia mengetik “Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam” dan melihat Kamis yang sudah padat bergeser ke skor berlebih." },
  { name: "Kerja Sampingan", meta: "Kuliah + desain lepas", tags: ["Shift Barista Paruh Waktu", "Kuliah Tipografi", "Konten Sosmed Klien A"], quote: "Kuliah desain sambil bekerja di kedai kopi, lalu datang proyek kilat klien. Kartu keputusan menunjukkan jam mana yang masih longgar untuk briefing dan revisi tanpa menabrak shift." },
  { name: "Mahasiswa Baru", meta: "Semester awal", tags: ["Kalkulus I", "Pengantar Algoritma", "Latihan UKM Robotika"], quote: "Semester pertama dan ingin mencoba satu UKM robotika. Dengan simulasi, ia tahu latihan hari Rabu masih muat, dan tugas Kalkulus tetap punya slot belajar sendiri." },
];

const FAQS: Faq[] = [
  { q: "Apa itu Penjadwal Cerdas dan untuk siapa?", a: "Penjadwal Cerdas adalah aplikasi untuk mahasiswa yang ingin tahu dampak sebuah kegiatan baru terhadap jadwalnya sebelum mengiyakan. Ia menghitung beban harian dan mingguan, mendeteksi bentrok, lalu memberi kartu keputusan." },
  { q: "Perlu mendaftar atau punya keahlian teknis?", a: "Tidak. Tidak ada akun yang perlu dibuat. Kamu bisa langsung membuka aplikasi, memilih persona demo, atau mengetik satu kalimat seperti “Rapat UKM Kamis jam 7 malam, 2 jam”." },
  { q: "Bisakah mengimpor jadwal yang sudah ada?", a: "Bisa. Kamu dapat mengunggah tangkapan layar KRS atau berkas .ics, menempel pesan dari grup WhatsApp, atau memasukkan kegiatan secara manual lewat tab Atur sendiri." },
  { q: "Apakah bisa dipakai tanpa internet?", a: "Kalender dan perhitungan beban tetap berjalan saat luring. Fitur yang memakai AI, seperti ekstraksi dari teks, pembacaan KRS, dan pemecahan tugas, memerlukan koneksi internet." },
  { q: "Bagaimana skor beban dihitung?", a: "Skor harian S = min(100, 70R + 10J + 10M + 10Q), dengan R rasio jam terpakai terhadap kapasitas, J jeda yang terlalu mepet, M waktu istirahat yang terpotong, dan Q tugas mendesak. Di bawah 50 Ringan, 50–74 Padat, 75 ke atas Overload." },
  { q: "Apa beda bentrok keras dan bentrok lunak?", a: "Bentrok keras berarti dua kegiatan bertabrakan di jam yang sama. Bentrok lunak berarti jeda antar-kegiatan terlalu pendek atau waktu istirahatmu terpotong. Tingkat ketiga menilai pekan: rawan bila ada hari berlebih atau hari padat berturut-turut." },
  { q: "Apakah AI yang menentukan keputusannya?", a: "Tidak. Keputusan dihitung dengan aturan yang bisa kamu periksa. AI hanya membantu menyusun draf dari teks dan menjelaskan hasilnya dengan bahasa yang mudah dibaca." },
  { q: "Apakah data jadwalku aman?", a: "Pada versi ini jadwalmu hanya ada di sesi peramban, tanpa akun dan tanpa basis data. Teks baru dikirim ke aplikasi saat kamu menekan tombol yang memakai AI, misalnya Susun draf." },
];

const FOOT = [
  ["Aplikasi", [["Kalender", APP], ["Tugas", APP], ["Beban", APP], ["Profil", APP]]],
  ["Sumber", [["Cara Hitung Skor", "#faq"], ["Persona Demo", "#persona"], ["Impor Jadwal", "#fitur"], ["Tanya Jawab", "#faq"]]],
  ["Halaman", [["Fitur", "#fitur"], ["Dasbor", "#dasbor"], ["Mode Pakai", "#mode"], ["Beranda", "#top"]]],
] as const;

export function LandingPage() {
  return (
    <div id="top" className={cx("ld", manrope.variable)}>
      {/* Navigasi */}
      <header>
        <Wrap className="flex h-[88px] items-center justify-between md:h-[149px] xl:px-4">
          <Link href="#top" aria-label="Penjadwal, ke atas"><Logo className="text-[22px] md:text-[30px]" /></Link>
          <nav aria-label="Navigasi utama" className="hidden gap-10 text-[20px] lg:flex">
            {NAV.map(([l, h]) => <a key={l} href={h} className="transition-opacity hover:opacity-60">{l}</a>)}
          </nav>
          <div className="flex items-center gap-7">
            <Link href={APP} className="hidden text-[20px] md:block">Lihat Demo</Link>
            <Btn size="md" className="!h-11 !px-5 text-[15px] md:!h-[72px] md:!px-8">Coba Gratis</Btn>
          </div>
        </Wrap>
      </header>

      {/* Hero */}
      <section className="ld-hero relative mx-3 overflow-hidden rounded-[32px] md:mx-8 md:rounded-[64px] xl:mx-[43px]">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center px-5 pt-16 text-center text-white md:pt-[134px]">
          <span className="inline-flex items-center gap-3 rounded-full border border-white/50 bg-white/20 p-1.5 pr-5 text-[15px] backdrop-blur-sm md:text-[22px]">
            <span className="rounded-full bg-white px-5 py-2.5 text-[#111]">Baru</span>
            <span className="text-white/85">| Simulasi beban sebelum kamu bilang ya</span>
          </span>
          <h1 className="mt-10 text-[40px] leading-[1.15] md:mt-[48px] md:text-[72px] xl:text-[80px] xl:leading-[100px]">Jadwal Kuliahmu, Lebih Ringan Dan Lebih Cerdas.</h1>
          <p className="mt-8 max-w-[1000px] text-[17px] leading-[1.6] text-white/90 md:text-[24px]">Aplikasi penjadwal yang membantu mahasiswa menghitung beban, mendeteksi bentrok, dan memutuskan dengan tenang, semuanya dalam satu tempat.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4 md:mt-[56px]">
            <Btn variant="light">Coba Gratis Sekarang</Btn>
            <Btn variant="ghost"><Play size={26} strokeWidth={1.5} />Lihat Demo Langsung</Btn>
          </div>
        </div>
        <div className="mx-auto mt-14 h-[520px] max-w-[1598px] overflow-hidden px-4 md:mt-[84px] md:h-[760px] md:px-8 xl:px-[118px]">
          <HeroDash />
        </div>
      </section>

      {/* Sumber jadwal */}
      <Wrap className="pb-[72px] pt-14 text-center md:pt-[72px]">
        <p className="text-[18px] md:text-[22px]">Menerima jadwal dari sumber yang sudah kamu pakai</p>
        <ul className="ld-fade-x mt-10 flex flex-wrap items-center justify-center gap-x-12 gap-y-6 text-[#9ba1ab] md:mt-[60px] md:justify-between md:gap-x-6">
          {SOURCES.map(([I, l]) => <li key={l} className="flex items-center gap-2.5 text-[20px] font-semibold tracking-[-0.03em] md:text-[26px]"><I size={28} strokeWidth={1.75} />{l}</li>)}
        </ul>
      </Wrap>

      {/* Tentang */}
      <section className="py-14 md:py-[90px]">
        <Wrap>
          <Badge icon={Users}>Tentang Kami</Badge>
          <div className="mt-8 grid gap-8 lg:grid-cols-[706px_1fr] md:mt-6">
            <H2>Semua Yang Kamu Perlukan Untuk Bergerak Lebih Tenang</H2>
            <div>
              <P>Penjadwal Cerdas membantumu mengambil keputusan yang lebih baik lewat simulasi beban mingguan, deteksi bentrok tiga tingkat, dan estimasi harian.</P>
              <P>Fitur yang menjaga jadwalmu tetap terhubung dan masuk akal.</P>
              <Btn href="#fitur" className="mt-8">Pelajari Lebih Lanjut</Btn>
            </div>
          </div>
          <div className="mt-12 grid gap-10 md:mt-[100px] md:grid-cols-3 md:gap-[44px]">
            {ABOUT.map(([t, d], i) => (
              <div key={t} className={cx("rounded-[40px] md:p-0", i === 1 && "ld-line -mt-1 p-3 md:-mt-3 md:p-4")}>
                <AboutArt n={i as 0 | 1 | 2} />
                <h3 className="mt-6 px-3 text-[26px] md:mt-[28px] md:px-[22px] md:text-[30px]">{t}</h3>
                <P className="px-3 !text-[19px] !leading-[44px] md:px-[22px]">{d}</P>
              </div>
            ))}
          </div>
        </Wrap>
      </section>

      {/* Fitur */}
      <section id="fitur" className="scroll-mt-4 pb-10 pt-14 md:pt-[90px]">
        <Wrap className="text-center">
          <Badge icon={Layers}>Fitur</Badge>
          <H2 className="mx-auto mt-6 max-w-[900px]">Dibuat Untuk Ritme Kuliah Modern, Sesuai Gaya Hidupmu</H2>
          <P className="mt-6 !text-[18px] md:!text-[22px]">Dari mahasiswa aktivis hingga yang kuliah sambil bekerja, Penjadwal Cerdas menyesuaikan diri dengan cara kamu menjalani hari.</P>
        </Wrap>
      </section>
      {SPOTLIGHTS.map((s, i) => (
        <section key={s.title} className={cx("py-12 md:py-[110px]", i === 1 && "bg-[#fafafa]")}>
          <Wrap className="grid max-w-[1348px] items-center gap-10 lg:grid-cols-2 lg:gap-[100px]">
            <div className={cx("max-w-[660px]", i === 1 && "lg:order-2")}>
              <Badge icon={Star}>Sorotan Fitur</Badge>
              <H2 className="mt-8 !leading-[1.15]">{s.title}</H2>
              <P className="mt-6">{s.body}</P>
              <Btn className="mt-6">Pelajari Lebih Lanjut</Btn>
            </div>
            <div className={cx("flex", i === 1 ? "lg:order-1 lg:justify-start" : "lg:justify-end")}>{s.frame}</div>
          </Wrap>
        </section>
      ))}

      {/* Dasbor */}
      <section id="dasbor" className="scroll-mt-4 pb-16 pt-16 md:pt-[110px]">
        <Wrap className="relative text-center">
          <Badge icon={LayoutDashboard}>Pengalaman Aplikasi</Badge>
          <H2 className="mx-auto mt-8">Dasbor Yang Dirancang Untuk Kejelasan</H2>
          <P className="mt-6 !text-[18px] md:!text-[22px]">Tata letak fokus, hitungan beban real-time, dan interaksi yang intuitif.</P>
          <Btn className="mt-8 md:mt-[40px]">Jelajahi Dasbor</Btn>
          {[[CalendarDays, "left-0 top-[198px]"], [MessageCircle, "left-[371px] top-[287px]"], [FileText, "right-[403px] top-[287px]"], [CalendarClock, "right-0 top-[194px]"]].map(([I, pos], k) => {
            const Ic = I as typeof Play;
            return <span key={k} aria-hidden="true" className={cx("absolute hidden size-[132px] place-items-center rounded-[36px] border border-[#e6e9ef] bg-white shadow-[0_10px_30px_rgba(20,40,90,0.06)] xl:grid", pos as string)}><Ic size={56} strokeWidth={1.25} /></span>;
          })}
        </Wrap>
        <Wrap className="mt-14 md:mt-[70px]"><FullDash /></Wrap>
        <Wrap className="mt-10 grid gap-10 text-left md:mt-[100px] md:grid-cols-3 md:gap-0">
          {[["4,2 jam", "", "Rata-rata beban harian"], ["68", "+5 poin", "Skor beban mingguan"], ["76%", "", "Kapasitas harian terpakai"]].map(([v, c, l], k) => (
            <div key={l} className={cx("md:px-[60px]", k === 0 && "md:pl-0", k > 0 && "md:border-l md:border-[#e6efd6]")}>
              <p className="flex items-center gap-3 text-[48px] font-medium tracking-[-0.04em] md:text-[64px]">{v}{c && <span className="rounded-full bg-[#a6ff1f] px-3.5 py-1 text-[18px] tracking-normal">{c}</span>}</p>
              <p className="mt-2 text-[20px] md:text-[24px]">{l}</p>
            </div>
          ))}
        </Wrap>
      </section>

      {/* Mode pakai */}
      <section id="mode" className="scroll-mt-4 py-14 md:py-[100px]">
        <Wrap className="text-center">
          <Badge icon={Check}>Mulai gratis, tanpa perlu akun.</Badge>
          <H2 className="mt-8">Dua Cara Pakai Yang Menyesuaikan Kebutuhanmu</H2>
          <P className="mt-6 !text-[18px] md:!text-[22px]">Mulai dari jadwal yang kamu tulis sendiri, atau biarkan AI membaca jadwal dari chat dan KRS.</P>
        </Wrap>
        <Wrap className="mt-12 grid max-w-[1228px] gap-6 md:mt-[100px] md:grid-cols-2 md:items-start md:gap-[30px]">
          {MODES.map((m) => (
            <div key={m.name} className={cx("rounded-[48px] p-[10px]", m.rec ? "ld-line" : "border border-[#e6e9ef]")}>
              <div className={cx("rounded-[40px] p-7 md:p-[30px]", m.rec ? "ld-dark text-white" : "ld-dots")}>
                <p className="flex flex-wrap items-center gap-3 text-[32px] font-medium tracking-[-0.03em] md:text-[40px]">{m.name}{m.rec && <span className="rounded-full bg-white/25 px-4 py-1.5 text-[18px] font-normal tracking-normal">Disarankan</span>}</p>
                <p className={cx("mt-3 text-[18px]", m.rec ? "text-white/90" : "text-[#222]")}>{m.note}</p>
                <p className="mt-6 flex items-end gap-3 text-[56px] font-medium leading-none tracking-[-0.04em] md:text-[64px]">Rp0<span className="pb-2 text-[18px] font-normal tracking-normal">/ tanpa akun</span></p>
                <Link href={APP} className="mt-6 flex h-[68px] items-center justify-center rounded-full border border-[#111]/80 bg-white text-[18px] font-medium text-[#111] md:h-[78px]">Pilih Mode</Link>
              </div>
              <ul className="grid gap-5 px-5 pb-6 pt-8 text-[19px] md:text-[21px]">
                {m.items.map((it) => <li key={it} className="flex items-center gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#2fae7a,#0057ff)]"><Check size={14} strokeWidth={3} className="text-white" /></span>{it}</li>)}
              </ul>
            </div>
          ))}
        </Wrap>
        <Wrap className="mt-6 max-w-[1228px] md:mt-[30px]">
          <div className="ld-dark flex flex-col justify-between gap-8 rounded-[48px] px-7 py-10 text-white md:h-[330px] md:flex-row md:items-center md:px-[80px] md:py-0">
            <div className="max-w-[760px]">
              <h3 className="text-[34px] md:text-[56px]">Ingin Coba Dengan Data Contoh?</h3>
              <p className="mt-4 text-[18px] leading-[1.8] md:text-[22px] md:leading-[40px]">Pilih satu dari tiga persona demo, lalu lihat langsung bagaimana kartu keputusan bekerja pada jadwal yang realistis.</p>
            </div>
            <Btn variant="lime" href={APP} size="md" className="!h-[68px] shrink-0">Coba Persona Demo</Btn>
          </div>
        </Wrap>
      </section>

      {/* Persona */}
      <section id="persona" className="scroll-mt-4 py-14 md:py-[100px]">
        <Wrap className="relative">
          <Badge icon={Users}>Persona Demo</Badge>
          <H2 className="mt-7 !leading-[1.2]">Dipakai Beragam Gaya Kuliah</H2>
          <P className="mt-3 !text-[18px] !leading-[1.6] md:!text-[22px]">Lihat bagaimana tiga persona demo mengatur jadwal dan mengambil keputusan dengan Penjadwal Cerdas.</P>
          <PersonaSlider items={PERSONAS} />
        </Wrap>
      </section>

      {/* Tanya jawab */}
      <section id="faq" className="scroll-mt-4 bg-[#fafafa] py-14 md:py-[86px]">
        <Wrap className="grid gap-10 lg:grid-cols-[512px_1fr] lg:gap-[64px]">
          <div className="flex flex-col justify-between gap-10">
            <div>
              <H2 className="!leading-[1.2] md:!text-[60px] md:!leading-[80px]">Pertanyaanmu, Dijawab Dengan Jelas</H2>
              <P className="mt-5 !text-[18px] !leading-[1.8] md:!text-[22px]">Pelajari bagaimana Penjadwal Cerdas membantu mahasiswa mengatur beban dengan lebih tenang.</P>
            </div>
            <AskCard />
          </div>
          <FaqList items={FAQS} />
        </Wrap>
      </section>

      {/* Ajakan akhir + footer */}
      <section className="py-14 md:pt-[82px]">
        <Wrap>
          <div className="ld-dark rounded-[40px] px-6 pb-24 pt-14 text-center text-white md:h-[455px] md:rounded-[64px] md:pt-[96px]">
            <h2 className="text-[34px] md:text-[56px]">Siap Menyusun Pekanmu?</h2>
            <p className="mt-4 text-[17px] md:text-[22px]">Ketik satu kalimat, lihat dampaknya ke bebanmu, lalu putuskan. Tanpa spam, tanpa akun.</p>
            <div className="mx-auto mt-8 flex max-w-[890px] items-center justify-between gap-3 rounded-full border-[5px] border-white/90 bg-[#fcfdff] p-2 pl-6 text-left md:mt-[48px] md:h-[108px] md:pl-[40px]">
              <span className="truncate text-[16px] text-[#111] md:text-[22px]">Rapat UKM Selasa jam 7 malam, 2 jam</span>
              <Btn variant="lime" size="md" className="shrink-0 !h-12 md:!h-[86px]">Coba Sekarang</Btn>
            </div>
          </div>
          <footer className="mt-16 grid gap-10 md:mt-[150px] md:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr] md:gap-8">
            <div><Logo className="text-[28px]" /><p className="mt-5 max-w-[440px] text-[20px] leading-[44px] text-[#444]">Penjadwal cerdas untuk mahasiswa: hitung beban, deteksi bentrok, dan putuskan dengan tenang.</p></div>
            {FOOT.map(([h, links]) => (
              <nav key={h} aria-label={h}><p className="text-[22px] font-medium">{h}</p><ul className="mt-6 grid gap-4 text-[21px] text-[#555]">{links.map(([l, href]) => <li key={l}><a href={href} className="hover:text-[#111]">{l}</a></li>)}</ul></nav>
            ))}
            <div><p className="text-[22px] font-medium">Dikembangkan oleh</p><p className="mt-6 text-[21px] text-[#555]">Tim Salam 3 Jari</p><Link href={APP} className="mt-5 inline-flex items-center gap-2 text-[21px] text-[#0057ff]"><Burst size={20} />Buka aplikasi</Link></div>
          </footer>
          <p className="mt-14 border-t border-[#e6e8ec] pt-12 text-center text-[20px] text-[#444]">© 2026 Penjadwal Cerdas Mahasiswa. Hak cipta dilindungi.</p>
        </Wrap>
      </section>
    </div>
  );
}
