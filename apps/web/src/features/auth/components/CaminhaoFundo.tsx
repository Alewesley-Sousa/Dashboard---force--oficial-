/**
 * Ilustração própria (genérica, sem marca) de um caminhão com carreta, vista de lado.
 * Usa `currentColor`: a cor e a opacidade vêm de quem a coloca na tela.
 */
export function CaminhaoFundo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 260" fill="none" aria-hidden="true" focusable="false" className={className}>
      {/* estrada */}
      <path d="M0 238H800" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".5" />
      <path d="M40 252H140M220 252H320M400 252H500M580 252H680" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".35" />

      {/* carreta (baú) */}
      <rect x="20" y="56" width="470" height="146" rx="10" fill="currentColor" opacity=".16" />
      <rect x="20" y="56" width="470" height="146" rx="10" stroke="currentColor" strokeWidth="3" />
      <path d="M115 56v146M210 56v146M305 56v146M400 56v146" stroke="currentColor" strokeWidth="2" opacity=".35" />
      <rect x="20" y="200" width="470" height="12" rx="3" fill="currentColor" opacity=".5" />

      {/* cabine */}
      <path d="M505 204V92c0-14 8-24 24-24h72c14 0 24 6 32 20l30 54h38c14 0 22 8 22 22v40z" fill="currentColor" opacity=".22" />
      <path d="M505 204V92c0-14 8-24 24-24h72c14 0 24 6 32 20l30 54h38c14 0 22 8 22 22v40z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M540 90h58c8 0 12 3 16 10l20 36h-94z" fill="currentColor" opacity=".35" />
      <rect x="500" y="34" width="9" height="84" rx="4" fill="currentColor" opacity=".6" />
      <rect x="716" y="168" width="10" height="16" rx="3" fill="currentColor" opacity=".7" />
      <rect x="708" y="192" width="22" height="14" rx="4" fill="currentColor" opacity=".6" />

      {/* rodas */}
      {[105, 175, 565, 645].map((x) => (
        <g key={x}>
          <circle cx={x} cy="214" r="28" fill="currentColor" opacity=".75" />
          <circle cx={x} cy="214" r="12" fill="currentColor" opacity=".25" />
        </g>
      ))}
    </svg>
  );
}
