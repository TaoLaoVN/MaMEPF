import { ArrowRight, CheckCircle2, ChevronRight, FileText, Globe2, ShieldCheck, Zap } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge, Button, Card } from "../components/ui.tsx";
import { DISCIPLINE_ICONS } from "../data/disciplineIcons.ts";
import { DISCIPLINE_LABELS, DISCIPLINE_META, DISCIPLINES, MODULES } from "../data/modules.ts";
import { OFFLINE } from "../lib/offline.ts";
import { getRecent } from "../lib/recent.ts";
import { REGIONS } from "../lib/regions.ts";

const FEATURES = [
  {
    icon: Globe2,
    title: "Theo khu vực",
    body: "Mã tiêu chuẩn tự chuyển theo khu vực — BS 7671 cho GCC/Vương quốc Anh, IS 3961 cho Ấn Độ, AS/NZS 3008 cho Úc. Bộ chọn ba cấp: Khu vực → Quốc gia → Cơ quan ban hành.",
  },
  {
    icon: ShieldCheck,
    title: "Dẫn chiếu tiêu chuẩn",
    body: "Mọi kết quả đều dẫn chiếu đúng điều khoản và bảng số liệu được dùng. Bảng số liệu đầy đủ tích hợp sẵn trong bộ máy tính toán — không hộp đen, không tra cứu ngoài.",
  },
  {
    icon: FileText,
    title: "Kết quả truy vết được",
    body: "Mỗi kết quả liệt kê các giả định, điều khoản/bảng tiêu chuẩn được dùng, và trạng thái từng kiểm tra: đạt, không đạt hoặc chưa chạy.",
  },
];

export default function Home() {
  if (OFFLINE) return <AndroidHome />;

  return (
    <div>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="pointer-events-none absolute left-1/2 top-[-10%] h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-brand/20 blur-[120px]" />
        <div className="container-page relative py-20 sm:py-28 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-fade-up">
              <Badge tone="brand" className="mb-5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" /> MaMEPF
              </Badge>
            </div>
            <h1 className="animate-fade-up text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Tính toán kỹ thuật MEP
              <br className="hidden sm:block" /> <span className="text-gradient">chuẩn xác, có dẫn chiếu.</span>
            </h1>
            <p className="animate-fade-up mx-auto mt-6 max-w-2xl text-lg text-muted">
              Tính tiết diện cáp, tải lạnh, thiết kế ống nước và hệ thống PCCC — đúng tiêu chuẩn cho khu vực
              GCC, châu Âu, Ấn Độ và Úc. Dẫn chiếu điều khoản cụ thể. In được. Miễn phí.
            </p>
            <div className="animate-fade-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/calc/cable-sizing">
                <Button size="lg" className="w-full sm:w-auto">
                  Dùng ngay Tính chọn tiết diện cáp <ArrowRight size={18} />
                </Button>
              </Link>
              <Link to="/modules">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Khám phá các công cụ
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
              {["5 khu vực", OFFLINE ? "23 máy tính" : "26 công cụ", "Dẫn chiếu tiêu chuẩn", "Điện Việt Nam"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-success" /> {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────── */}
      <section className="container-page pb-8">
        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} className="p-6">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                <f.icon size={22} />
              </div>
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ── Disciplines ──────────────────────────────────────────────────── */}
      <section className="container-page py-16">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">Đầy đủ các ngành, một bộ máy tính toán</h2>
          <p className="mt-2 text-muted">Điện, HVAC, nước và PCCC trong cùng một ứng dụng.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {DISCIPLINES.filter((d) => !(OFFLINE && d === "Reports")).map((d) => (
            <Card key={d} className="flex flex-col items-center gap-2 p-6 text-center transition hover:-translate-y-0.5 hover:shadow-glow">
              <span className="text-3xl">{DISCIPLINE_META[d].icon}</span>
              <span className="font-semibold">{DISCIPLINE_LABELS[d]}</span>
              <Badge>{DISCIPLINE_META[d].count} công cụ</Badge>
            </Card>
          ))}
        </div>
      </section>

      {/* ── Regions ──────────────────────────────────────────────────────── */}
      <section className="container-page pb-20">
        <Card className="overflow-hidden">
          <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-5">
            {REGIONS.map((r) => (
              <div key={r.code} className="bg-surface p-6">
                <div className="text-3xl">{r.flag}</div>
                <div className="mt-3 font-bold">{r.shortVi}</div>
                <div className="mt-1 text-sm text-muted">{r.standard}</div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="container-page pb-24">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-brand/10 via-surface to-surface p-10 text-center sm:p-14">
          <Zap className="mx-auto mb-4 text-brand" size={32} />
          <h2 className="text-2xl font-bold sm:text-3xl">Bắt đầu tính toán trong vài giây</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">
            {OFFLINE
              ? "Tính toán chạy ngay trên thiết bị này. Không cần tài khoản, không cần máy chủ."
              : "Mở một công cụ tính toán và chạy trên dịch vụ tính toán MaMEPF trên máy tính của bạn."}
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/calc/vietnam-electrical">
              <Button size="lg">Điện Việt Nam <ArrowRight size={18} /></Button>
            </Link>
            <Link to="/calc/cable-sizing">
              <Button size="lg" variant="outline">Tính chọn tiết diện cáp</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

const FEATURED_PATHS = ["/calc/voltage-drop", "/calc/pipe-sizing", "/calc/cooling-load", "/calc/sprinkler"];

type ModuleItem = (typeof MODULES)[number];

function AndroidHome() {
  const recent = getRecent()
    .map((path) => MODULES.find((m) => m.path === path))
    .filter((m): m is ModuleItem => Boolean(m));
  const featured = FEATURED_PATHS.map((path) => MODULES.find((m) => m.path === path)).filter((m): m is ModuleItem => Boolean(m));
  const list = recent.length > 0 ? recent : featured;

  return (
    <div className="container-page android-home py-5">
      <Link to="/calc/vietnam-electrical" className="block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <Card className="relative overflow-hidden border-transparent bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-5 text-white shadow-lg">
          <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15">
                <Zap size={23} />
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">TCVN · Ngoại tuyến</span>
            </div>
            <h1 className="mt-4 text-xl font-bold">Chọn dây dẫn & CB</h1>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-blue-50">
              Tính chọn cáp điện theo điều kiện lắp đặt và tiêu chuẩn Việt Nam.
            </p>
            <span className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-blue-800">
              Bắt đầu tính toán <ArrowRight size={17} />
            </span>
          </div>
        </Card>
      </Link>

      <section className="mt-6" aria-labelledby="home-list-title">
        <h2 id="home-list-title" className="mb-2 text-lg font-bold">
          {recent.length > 0 ? "Dùng gần đây" : "Công cụ nổi bật"}
        </h2>
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {list.map((m) => {
            const Icon = DISCIPLINE_ICONS[m.discipline];
            return (
              <li key={m.id}>
                <Link to={m.path!} className="flex min-h-[4.25rem] items-center gap-3 px-3 py-2 active:bg-surface-2">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{m.nameVi}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {DISCIPLINE_LABELS[m.discipline]} · {m.standard}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
