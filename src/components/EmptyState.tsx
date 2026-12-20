import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

type Props = { icon: LucideIcon; title: string; hint: string; cta?: { href: string; label: string } };

export default function EmptyState({ icon: Icon, title, hint, cta }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-navy-200/70 bg-white px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-100 text-navy-700">
        <Icon className="h-7 w-7" />
      </span>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="max-w-xs text-sm text-navy-500">{hint}</p>
      {cta && (
        <Link href={cta.href} className="mt-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white">
          {cta.label}
        </Link>
      )}
    </div>
  );
}
