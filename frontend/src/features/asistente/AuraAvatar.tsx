import { useId } from 'react'

/**
 * Aura, la asistente virtual de DentaFlow (C-26): retrato ilustrado propio de una asistente cercana, con sonrisa
 * cálida, cabello azul medianoche con un mechón turquesa, vincha con auricular y micrófono, y chaqueta clínica con el
 * emblema del molar de DentaFlow en turquesa luminoso. Siempre decorativo: el nombre se lee en el texto de al lado.
 */
export function AuraAvatar({ className = 'h-11 w-11' }: { className?: string }) {
  const base = useId().replace(/:/g, '')
  const ids = { fondo: `aura-fondo-${base}`, pelo: `aura-pelo-${base}`, circulo: `aura-circulo-${base}` }
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`} data-avatar-aura>
      <defs>
        <radialGradient id={ids.fondo} cx="0.5" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#E6FFFA" />
          <stop offset="0.65" stopColor="#99F6E4" />
          <stop offset="1" stopColor="#2DD4BF" />
        </radialGradient>
        <linearGradient id={ids.pelo} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16223E" />
          <stop offset="1" stopColor="#0B132B" />
        </linearGradient>
        <clipPath id={ids.circulo}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ids.circulo})`}>
        <circle cx="32" cy="32" r="32" fill={`url(#${ids.fondo})`} />
        <path d="M15 31C14 17 22 9 32 9S50 17 49 31L50.5 43C51 47.5 48.5 49.5 45.5 47.6 44 49.4 41.5 49 40 47.2L32 46 24 47.2C22.5 49 20 49.4 18.5 47.6 15.5 49.5 13 47.5 13.5 43Z" fill={`url(#${ids.pelo})`} />
        <path d="M28 37h8v10h-8z" fill="#E9B48F" />
        <path d="M6 66C6 54 16 46.5 32 46.5S58 54 58 66Z" fill="#F8FAFC" />
        <path d="M26.5 46.6 32 55.5 37.5 46.6C36 46.3 34 46.2 32 46.2S28 46.3 26.5 46.6Z" fill="#14B8A6" />
        <path d="M26.5 46.6 32 55.5M37.5 46.6 32 55.5" stroke="#0D9488" strokeWidth="1" fill="none" />
        <path d="M22 48.5 27.5 58M42 48.5 36.5 58" stroke="#CBD5E1" strokeWidth="1" fill="none" />
        <circle cx="44" cy="56" r="3.6" fill="#0B132B" />
        <path d="M42.3 55.2C42.3 54.2 43 53.7 43.6 53.9 44 54 44 54.2 44.4 54 45 53.7 45.7 54.2 45.6 55.2 45.5 56.2 45.1 56.9 44.9 57.9 44.8 58.4 44.4 58.4 44.3 57.8 44.2 57.2 44 56.9 44 56.9S43.8 57.2 43.7 57.8C43.6 58.4 43.2 58.4 43.1 57.9 42.9 56.9 42.4 56.2 42.3 55.2Z" fill="none" stroke="#2DD4BF" strokeWidth="0.7" strokeLinejoin="round" />
        <ellipse cx="32" cy="29.5" rx="10.6" ry="12" fill="#F6CFAE" />
        <path d="M21.2 30C20.2 19.5 25.6 13.4 32.6 13.4 39.8 13.4 44.6 18.8 43 28.6 42.2 24.6 40.8 21.4 38.8 19.2 36.4 22.6 31.4 24.6 25.6 24.4 23.6 25.8 22.2 27.6 21.2 30Z" fill={`url(#${ids.pelo})`} />
        <path d="M25.4 21.6C30.6 21.4 35.4 19.4 38.2 16.2" stroke="#14B8A6" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        <path d="M18.6 28C18.2 15.5 25 9.8 32 9.8S45.8 15.5 45.4 28" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" fill="none" />
        <rect x="16.4" y="25.4" width="5.2" height="8.6" rx="2.6" fill="#14B8A6" />
        <rect x="42.4" y="25.4" width="5.2" height="8.6" rx="2.6" fill="#14B8A6" />
        <path d="M19 33.6C19.4 38.6 22.6 40.6 26.4 40.2" stroke="#14B8A6" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <circle cx="26.9" cy="40.1" r="1.4" fill="#2DD4BF" stroke="#0D9488" strokeWidth="0.5" />
        <path d="M25.8 25.4Q28 24.3 30 25.3M34 25.3Q36 24.3 38.2 25.4" stroke="#0B132B" strokeWidth="0.9" strokeLinecap="round" fill="none" />
        <ellipse cx="28" cy="29.2" rx="1.35" ry="1.75" fill="#0B132B" />
        <ellipse cx="36" cy="29.2" rx="1.35" ry="1.75" fill="#0B132B" />
        <circle cx="28.5" cy="28.5" r="0.45" fill="#FFFFFF" />
        <circle cx="36.5" cy="28.5" r="0.45" fill="#FFFFFF" />
        <circle cx="25.3" cy="33.4" r="1.8" fill="#F59E9E" opacity="0.5" />
        <circle cx="38.7" cy="33.4" r="1.8" fill="#F59E9E" opacity="0.5" />
        <path d="M28.6 34.6Q32 38.6 35.4 34.6Z" fill="#FFFFFF" stroke="#B4535A" strokeWidth="0.9" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
