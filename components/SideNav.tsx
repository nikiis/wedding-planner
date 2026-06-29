"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavItemActive, MAIN_NAV_ITEMS, SETUP_NAV_ITEM } from "@/lib/navigation";

interface SideNavProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function NavLink({
  href,
  label,
  description,
  active,
  onClick,
}: {
  href: string;
  label: string;
  description?: string;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`block rounded-lg px-3 py-2 transition-colors ${
        active
          ? "bg-rose-100 text-rose-800"
          : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
      }`}
    >
      <span className="block text-sm font-medium">{label}</span>
      {description && <span className="mt-0.5 block text-xs text-stone-500">{description}</span>}
    </Link>
  );
}

export default function SideNav({ mobileOpen, onMobileClose }: SideNavProps) {
  const pathname = usePathname();

  const navContent = (
    <>
      <div className="border-b border-stone-200 px-4 py-5">
        <Link href="/" className="text-lg font-semibold text-rose-700" onClick={onMobileClose}>
          Wedding Planner
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-stone-400">Plan</p>
        {MAIN_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            label={item.label}
            description={item.description}
            active={isNavItemActive(pathname, item.href)}
            onClick={onMobileClose}
          />
        ))}
      </nav>

      <div className="border-t border-stone-200 px-3 py-4">
        <NavLink
          href={SETUP_NAV_ITEM.href}
          label={SETUP_NAV_ITEM.label}
          description={SETUP_NAV_ITEM.description}
          active={isNavItemActive(pathname, SETUP_NAV_ITEM.href)}
          onClick={onMobileClose}
        />
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col border-r border-stone-200 bg-white lg:flex">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-stone-200 bg-white transition-transform duration-200 lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {navContent}
      </aside>
    </>
  );
}
