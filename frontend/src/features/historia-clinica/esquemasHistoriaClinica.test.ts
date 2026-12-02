import { describe, expect, it } from 'vitest'
import { esquemaAntecedentes, esquemaEvolucion } from './esquemasHistoriaClinica'
import { etiquetaDePieza, GRUPOS_DE_PIEZAS, PIEZAS_FDI } from './piezasDentales'

/** Spec historia-clinica (C-28): catálogo FDI y validaciones con los mismos límites del backend. */

const EVOLUCION = {
  turnoId: '',
  fechaAtencion: '2026-11-20',
  piezaDental: '36',
  diagnostico: 'Caries oclusal',
  tratamientoRealizado: 'Resina',
  indicacionesPostoperatorias: '',
  observaciones: '',
}

function errores(esquema: typeof esquemaEvolucion | typeof esquemaAntecedentes, datos: Record<string, unknown>) {
  const resultado = esquema.safeParse(datos)
  return resultado.success ? {} : Object.fromEntries(resultado.error.issues.map((i) => [i.path.join('.'), i.message]))
}

describe('piezas dentales FDI', () => {
  it('son las 32 piezas permanentes más General, en orden', () => {
    expect(PIEZAS_FDI).toHaveLength(33)
    expect(PIEZAS_FDI[0]).toBe('general')
    expect(PIEZAS_FDI.slice(1, 3)).toEqual(['11', '12'])
    expect(PIEZAS_FDI.at(-1)).toBe('48')
    expect(PIEZAS_FDI).not.toContain('19')
  })

  it('se agrupan por cuadrante para el selector', () => {
    expect(GRUPOS_DE_PIEZAS.map((grupo) => [grupo.nombre, grupo.piezas.length])).toEqual([
      ['General', 1],
      ['Superior derecho (11–18)', 8],
      ['Superior izquierdo (21–28)', 8],
      ['Inferior izquierdo (31–38)', 8],
      ['Inferior derecho (41–48)', 8],
    ])
  })

  it('tienen una etiqueta legible', () => {
    expect(etiquetaDePieza('36')).toBe('Pieza 36')
    expect(etiquetaDePieza('general')).toBe('General / Arcada completa')
  })
})

describe('esquema de evolución', () => {
  it('acepta una evolución completa y convierte los opcionales vacíos en null', () => {
    const resultado = esquemaEvolucion.parse(EVOLUCION)
    expect(resultado.turnoId).toBeNull()
    expect(resultado.indicacionesPostoperatorias).toBeNull()
    expect(esquemaEvolucion.parse({ ...EVOLUCION, turnoId: '120' }).turnoId).toBe(120)
  })

  it('exige pieza válida, fecha, diagnóstico y tratamiento', () => {
    expect(errores(esquemaEvolucion, { ...EVOLUCION, piezaDental: '' }).piezaDental).toBe('Elegí la pieza dental')
    expect(errores(esquemaEvolucion, { ...EVOLUCION, piezaDental: '19' }).piezaDental).toBe('Elegí la pieza dental')
    expect(errores(esquemaEvolucion, { ...EVOLUCION, fechaAtencion: '' }).fechaAtencion).toBe(
      'Completá la fecha de atención',
    )
    expect(errores(esquemaEvolucion, { ...EVOLUCION, diagnostico: '  ' }).diagnostico).toBe('Completá el diagnóstico')
    expect(errores(esquemaEvolucion, { ...EVOLUCION, tratamientoRealizado: '' }).tratamientoRealizado).toBe(
      'Completá el tratamiento',
    )
  })

  it('limita los textos a 2000 caracteres', () => {
    expect(errores(esquemaEvolucion, { ...EVOLUCION, diagnostico: 'a'.repeat(2001) }).diagnostico).toBe(
      'Hasta 2000 caracteres',
    )
  })
})

describe('esquema de antecedentes', () => {
  it('acepta todo vacío y lo manda como null', () => {
    expect(
      esquemaAntecedentes.parse({ alergias: '', medicacionActual: ' ', antecedentesMedicos: '', observacionesGenerales: '' }),
    ).toEqual({ alergias: null, medicacionActual: null, antecedentesMedicos: null, observacionesGenerales: null })
  })

  it('limita alergias y medicación a 1000 caracteres', () => {
    const vacios = { alergias: '', medicacionActual: '', antecedentesMedicos: '', observacionesGenerales: '' }
    expect(errores(esquemaAntecedentes, { ...vacios, alergias: 'a'.repeat(1001) }).alergias).toBe('Hasta 1000 caracteres')
    expect(errores(esquemaAntecedentes, { ...vacios, antecedentesMedicos: 'a'.repeat(2001) }).antecedentesMedicos).toBe(
      'Hasta 2000 caracteres',
    )
  })
})
