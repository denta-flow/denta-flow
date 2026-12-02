import type { ReactNode } from 'react'

/**
 * Pill con lo elegido en los pasos anteriores (C-25): la prestación y su duración en el paso 2, y prestación, día,
 * hora y profesional en el paso 3. El texto se lee completo; el ícono es decorativo.
 */
export function ResumenElegido({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex w-fit max-w-full items-center gap-2 rounded-full border border-marca-200 bg-marca-50 px-3.5 py-1.5 text-sm font-medium text-acento-fuerte dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa">
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        className="h-4 w-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8.5 4C6.5 4 5 5.6 5 7.8c0 3.4 1.6 4.6 2 9.2.2 1.9.8 3 1.8 3 1.6 0 1.4-4.8 3.2-4.8s1.6 4.8 3.2 4.8c1 0 1.6-1.1 1.8-3 .4-4.6 2-5.8 2-9.2C19 5.6 17.5 4 15.5 4c-1.6 0-2.2.8-3.5.8S10.1 4 8.5 4Z" />
      </svg>
      <span className="min-w-0">{children}</span>
    </p>
  )
}
