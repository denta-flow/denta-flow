/**
 * Isotipo de DentaFlow (C-25): un diente estilizado en verde petróleo atravesado por una línea de flujo turquesa que
 * termina en un punto, la agenda que avanza sin cortes. Siempre decorativo: el nombre se lee en el texto de al lado.
 * El mismo dibujo está en `public/favicon.svg`; si cambia uno, cambiar el otro.
 */
export function Isotipo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={className}>
      <rect width="48" height="48" rx="12" fill="#0F766E" />
      <path
        d="M16.5 11c-4.6 0-7.5 3.6-7.5 8.3 0 3.4 1.3 5.7 2.4 8.4 1.1 2.7 1.4 6 2.2 9.2.5 2 1.4 3.1 2.7 3.1 1.7 0 2.4-1.6 2.9-4l.9-4.3c.4-1.9 1.4-2.9 2.9-2.9s2.5 1 2.9 2.9l.9 4.3c.5 2.4 1.2 4 2.9 4 1.3 0 2.2-1.1 2.7-3.1.8-3.2 1.1-6.5 2.2-9.2 1.1-2.7 2.4-5 2.4-8.4 0-4.7-2.9-8.3-7.5-8.3-3 0-4.6 1.6-7.5 1.6S19.5 11 16.5 11Z"
        fill="#FFFFFF"
      />
      <path
        d="M12 23.5c4.2-3.2 8.4-3.2 12.3 0s8 3.2 11.7.2"
        fill="none"
        stroke="#0D9488"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="36" cy="23.6" r="2.4" fill="#0D9488" />
    </svg>
  )
}

interface LogoProps {
  /** Clases del texto "DentaFlow" (tamaño y color). */
  claseTexto?: string
  claseIsotipo?: string
}

/** Isotipo + nombre. El texto "DentaFlow" es el único nombre accesible. */
export function Logo({ claseTexto = 'text-lg font-bold text-texto', claseIsotipo = 'h-9 w-9' }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2">
      <Isotipo className={claseIsotipo} />
      <span className={`tracking-tight ${claseTexto}`}>DentaFlow</span>
    </span>
  )
}
