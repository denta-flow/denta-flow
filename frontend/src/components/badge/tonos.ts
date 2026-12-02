/**
 * Tonos de los badges (C-25). Cada uno define claro y oscuro con variantes `dark:` explícitas, porque `index.css`
 * reasigna algunos tonos en modo oscuro (p. ej. `rose-300` o los `slate-*`). En claro el texto 800/900 sobre el fondo 50
 * y en oscuro el 200/300 sobre el tono 400 al 15 % superan 4.5:1. `gris` usa `slate-*`, que ya cambia solo con el tema.
 */
export const CLASES_DE_TONO = {
  esmeralda:
    'border-emerald-600/40 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-300',
  turquesa: 'border-teal-600/40 bg-teal-50 text-teal-800 dark:border-teal-400/40 dark:bg-teal-400/15 dark:text-teal-300',
  cian: 'border-cyan-600/40 bg-cyan-50 text-cyan-900 dark:border-cyan-400/40 dark:bg-cyan-400/15 dark:text-cyan-300',
  violeta:
    'border-indigo-500/40 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-400/15 dark:text-indigo-200',
  ambar: 'border-amber-500/50 bg-amber-50 text-amber-900 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300',
  coral: 'border-rose-500/40 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-400/15 dark:text-rose-200',
  rojo: 'border-red-600/40 bg-red-50 text-red-800 dark:border-red-400/40 dark:bg-red-400/15 dark:text-red-200',
  gris: 'border-slate-400 bg-slate-100 text-slate-800',
} as const

export type TonoDeBadge = keyof typeof CLASES_DE_TONO

/** Tono de cada rol: el mismo en la tabla de usuarios y en la cabecera del panel. */
export const TONO_DE_ROL: Record<string, TonoDeBadge> = {
  administrador: 'turquesa',
  recepcion: 'cian',
  profesional: 'violeta',
}
