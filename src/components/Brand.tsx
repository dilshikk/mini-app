/** Название ресторана в шапке и на заставке. */
export default function Brand({ className = '' }: { className?: string }) {
  return <span className={`font-black tracking-[0.08em] text-navy ${className}`}>MADO</span>;
}
