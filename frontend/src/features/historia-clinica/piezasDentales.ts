/**
 * Piezas dentales en nomenclatura FDI (C-28; spec historia-clinica): las 32 piezas permanentes y "general" para una
 * atención de la arcada completa. Es el mismo catálogo que valida el backend (`PiezaDental`).
 */

export const PIEZA_GENERAL = 'general'

interface GrupoDePiezas {
  nombre: string
  piezas: string[]
}

function cuadrante(numero: number): string[] {
  return Array.from({ length: 8 }, (_, indice) => `${numero}${indice + 1}`)
}

/** Grupos para el selector: General y los cuatro cuadrantes, en el orden de la nomenclatura FDI. */
export const GRUPOS_DE_PIEZAS: GrupoDePiezas[] = [
  { nombre: 'General', piezas: [PIEZA_GENERAL] },
  { nombre: 'Superior derecho (11–18)', piezas: cuadrante(1) },
  { nombre: 'Superior izquierdo (21–28)', piezas: cuadrante(2) },
  { nombre: 'Inferior izquierdo (31–38)', piezas: cuadrante(3) },
  { nombre: 'Inferior derecho (41–48)', piezas: cuadrante(4) },
]

export const PIEZAS_FDI: string[] = GRUPOS_DE_PIEZAS.flatMap((grupo) => grupo.piezas)

export function etiquetaDePieza(pieza: string): string {
  return pieza === PIEZA_GENERAL ? 'General / Arcada completa' : `Pieza ${pieza}`
}
