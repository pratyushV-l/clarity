"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

  const links = [
    { href: "/", label: "Home" },
    { href: "/journal", label: "Journal" },
    { href: "/dashboard", label: "Dashboard" },
    { href: "/settings", label: "Settings" },
  ];

export function Navbar() {
  const pathname = usePathname();
  return (
  <nav aria-label="Primary" className="w-full sticky top-0 z-30 glass">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
    <span className="font-semibold tracking-tight text-lg">Clarity</span>
        <ul className="flex items-center gap-2">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={clsx(
                  "rounded-md px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 ring-offset-2 ring-foreground/40",
                  pathname === l.href ? "btn active" : "btn ghost"
                )}
                aria-current={pathname === l.href ? "page" : undefined}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
