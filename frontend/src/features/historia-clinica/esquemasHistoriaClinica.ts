import { z } from 'zod'
import { PIEZAS_FDI } from './piezasDentales'

/**
 * Validaciones de la historia clínica (C-28) con los límites del backend: alergias y medicación hasta 1000 caracteres;
 * el resto, hasta 2000. Los textos opcionales vacíos viajan como `null`.
 */

const CORTO = 1000
const LARGO = 2000

function opcional(maximo: number) {
  return z
    .string()
    .trim()
    .max(maximo, `Hasta ${maximo} caracteres`)
    .transform((valor) => (valor === '' ? null : valor))
}

function obligatorio(mensaje: string) {
  return z.string().trim().min(1, mensaje).max(LARGO, `Hasta ${LARGO} caracteres`)
}

export const esquemaAntecedentes = z.object({
  alergias: opcional(CORTO),
  medicacionActual: opcional(CORTO),
  antecedentesMedicos: opcional(LARGO),
  observacionesGenerales: opcional(LARGO),
})

export type CamposDeAntecedentes = z.input<typeof esquemaAntecedentes>
export type DatosDeAntecedentes = z.output<typeof esquemaAntecedentes>

export const esquemaEvolucion = z.object({
  turnoId: z.string().transform((valor) => (valor === '' ? null : Number(valor))),
  fechaAtencion: z.string().min(1, 'Completá la fecha de atención'),
  piezaDental: z.string().refine((valor) => PIEZAS_FDI.includes(valor), { message: 'Elegí la pieza dental' }),
  diagnostico: obligatorio('Completá el diagnóstico'),
  tratamientoRealizado: obligatorio('Completá el tratamiento'),
  indicacionesPostoperatorias: opcional(LARGO),
  observaciones: opcional(LARGO),
})

export type CamposDeEvolucion = z.input<typeof esquemaEvolucion>
export type DatosDeEvolucion = z.output<typeof esquemaEvolucion>
