'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  {
    href: '/commandes',
    label: 'Commandes',
    icon: (
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="M21 8 12 3 3 8m18 0v8l-9 5m9-13-9 5M3 8v8l9 5m0-13v13"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: '/paiements',
    label: 'Paiements',
    icon: (
      <svg viewBox="0 0 24 24" fill="none">
        <rect x="3" y="6" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="2" />
        <path d="M3 10h18" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="14.5" r="2" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    href: '/profil',
    label: 'Profil',
    icon: (
      <svg viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
        <path d="M4 20c1.6-3.2 4.6-5 8-5s6.4 1.8 8 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="nav">
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} className={pathname?.startsWith(item.href) ? 'active' : ''}>
          {item.icon}
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
