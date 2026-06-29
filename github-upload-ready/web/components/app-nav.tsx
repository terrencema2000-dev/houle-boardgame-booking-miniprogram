"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/auth";

const navItems = [
  { href: "/dashboard", label: "首页", match: ["/dashboard"] },
  { href: "/missions", label: "任务板", match: ["/missions"] },
  { href: "/my-missions", label: "我的任务", match: ["/my-missions"] },
  { href: "/leaderboard", label: "贡献榜", match: ["/leaderboard"] }
];

export function AppNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const items =
    role === "admin"
      ? [...navItems, { href: "/templates", label: "模板", match: ["/templates"] }, { href: "/review", label: "审核", match: ["/review"] }]
      : navItems;

  return (
    <nav className="mt-4 flex flex-wrap gap-2 text-sm font-medium">
      {items.map((item) => {
        const isActive = item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
        const className = isActive
          ? "rounded-md bg-slate-900 px-3 py-2 text-white"
          : "rounded-md bg-slate-100 px-3 py-2 text-slate-700 transition hover:bg-slate-200";

        return (
          <Link key={item.href} className={className} href={item.href}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
