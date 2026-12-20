import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

type Props = { title: string; kicker?: string; href?: string; linkLabel?: string; children: ReactNode };

export default function Section({ title, kicker, href, linkLabel, children }: Props) {
  return (
    <section className="pt-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {kicker && <p className="text-[11px] font-semibold uppercase tracking-widest text-honey">{kicker}</p>}
          <h2 className="text-lg font-bold">{title}</h2>
        </div>
        {href && linkLabel && (
          <Link href={href} className="flex shrink-0 items-center gap-0.5 text-[13px] font-medium text-navy-500">
            {linkLabel}
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
