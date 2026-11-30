import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="Rumo à UFRGS, início">
      <svg viewBox="0 0 64 64" className="size-9" aria-hidden>
        <rect width="64" height="64" rx="14" fill="var(--superficie-2)" />
        <path d="M12 46 32 16l20 30" fill="none" stroke="var(--marca)" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M20 46h24" stroke="var(--nivel-1)" strokeWidth="5" strokeLinecap="round" />
        <circle cx="32" cy="16" r="4" fill="var(--nivel-3)" />
      </svg>
      <span className="leading-tight">
        <span className="block font-titulo text-base font-semibold">Rumo à UFRGS</span>
        <span className="block text-xs text-texto-fraco">Sistema de estudos</span>
      </span>
    </Link>
  );
}
