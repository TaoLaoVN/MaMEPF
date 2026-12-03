import { Droplets, Flame, HardDrive, House, Menu, Search, Wind, X, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { MODULES } from "../data/modules.ts";
import { OFFLINE } from "../lib/offline.ts";
import { pushRecent } from "../lib/recent.ts";
import BackupModal from "./BackupModal.tsx";
import CommandPalette from "./CommandPalette.tsx";
import ThemeToggle from "./ThemeToggle.tsx";

const LINKS = [
  { to: "/calc/vietnam-electrical", label: "Điện Việt Nam" },
  { to: "/", label: "Trang chủ" },
  { to: "/modules", label: "Công cụ" },
  { to: "/about", label: "Giới thiệu" },
  { to: "/tools/cable-schedule", label: "Tính theo lô", onlineOnly: true },
  { to: "/tools/projects", label: "Dự án", onlineOnly: true },
];

const ANDROID_TABS = [
  { id: "home", to: "/", label: "Trang chủ", icon: House },
  { id: "Electrical", to: "/modules?discipline=Electrical", label: "Điện", icon: Zap },
  { id: "Plumbing", to: "/modules?discipline=Plumbing", label: "Nước", icon: Droplets },
  { id: "Mechanical", to: "/modules?discipline=Mechanical", label: "HVAC", icon: Wind },
  { id: "Fire", to: "/modules?discipline=Fire", label: "PCCC", icon: Flame },
] as const;

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setShowSearch((s) => !s);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (loc.pathname.startsWith("/calc/")) pushRecent(loc.pathname);
  }, [loc.pathname]);
  const links = LINKS.filter((l) => !(OFFLINE && l.onlineOnly));
  const currentTab = loc.pathname === "/"
    ? "home"
    : loc.pathname === "/modules"
      ? new URLSearchParams(loc.search).get("discipline")
      : MODULES.find((module) => module.path === loc.pathname)?.discipline ?? "Electrical";
  // Solar không có tab riêng mà nằm trong tab Điện.
  const activeTab = currentTab === "Solar" ? "Electrical" : currentTab;

  return (
    <>
    <header className={`app-header sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-xl ${OFFLINE ? "android-app-header" : ""}`}>
      <nav className={OFFLINE ? "container-page flex h-14 items-center justify-between gap-4 md:h-16" : "container-page flex h-16 items-center justify-between gap-4"}>
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="MaMEPF Logo" className={`rounded-xl shadow-sm ${OFFLINE ? "h-8 w-8 md:h-9 md:w-9" : "h-9 w-9"}`} />
          <span className="text-lg font-extrabold tracking-tight">
            Ma<span className="text-brand">MEPF</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? "bg-surface-2 text-fg" : "text-muted hover:text-fg"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-muted hover:border-brand/50 hover:text-foreground"
            onClick={() => setShowSearch(true)}
            title="Tìm kiếm nhanh công cụ (Ctrl + K)"
          >
            <Search size={15} />
            <span className="hidden md:inline">Tìm công cụ...</span>
            <kbd className="hidden rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-muted md:inline">Ctrl K</kbd>
          </button>
          <button
            type="button"
            className="flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-muted hover:text-foreground"
            onClick={() => setShowBackup(true)}
            title="Sao lưu & Khôi phục dữ liệu (.mame)"
          >
            <HardDrive size={15} />
            <span className="hidden sm:inline">Sao lưu</span>
          </button>
          <ThemeToggle />
          {!OFFLINE && (
            <button
              className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface md:hidden"
              aria-label="Mở hoặc đóng menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
        </div>
      </nav>

      {open && (
        <div className="border-t border-border bg-surface md:hidden">
          <div className="container-page flex flex-col py-2">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-3 text-sm font-medium ${
                  loc.pathname === l.to ? "bg-surface-2 text-fg" : "text-muted"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
    {OFFLINE && (
      <nav className="android-bottom-nav md:hidden" aria-label="Điều hướng chính">
        {ANDROID_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <Link key={tab.id} to={tab.to} aria-current={isActive ? "page" : undefined}>
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    )}
    <BackupModal isOpen={showBackup} onClose={() => setShowBackup(false)} />
    <CommandPalette isOpen={showSearch} onClose={() => setShowSearch(false)} />
    </>
  );
}
