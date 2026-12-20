/** Название ресторана в шапке и на заставке. */
export default function Brand({ className = '' }: { className?: string }) {
  return <span className={`font-black tracking-[0.18em] ${className}`}>MADO</span>;
}
