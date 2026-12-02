import type { Horario, Parametro, ResultadoBloqueo } from '../features/configuracion/api'
import type { Manejador } from './apiSimulada'
import { PROFESIONALES, SILLONES } from './datosRecursos'
import { ADMIN } from './datosUsuarios'

/** Datos ficticios para los tests de configuración clínica (C-26; Ley 25.326: nada real). */

/** Desordenados a propósito: la pantalla los agrupa por día y los ordena por hora. */
export const HORARIOS_LAURA: Horario[] = [
  { id: 3, profesionalId: 10, dia: 'LUNES', inicio: '14:00', fin: '18:00' },
  { id: 5, profesionalId: 10, dia: 'MIERCOLES', inicio: '09:00', fin: '13:00' },
  { id: 1, profesionalId: 10, dia: 'LUNES', inicio: '09:00', fin: '13:00' },
]

export const PARAMETROS: Parametro[] = [
  {
    clave: 'anticipacion-minima-horas',
    descripcion: 'Anticipación mínima, en horas, para reservar, reprogramar o cancelar un turno',
    tipo: 'entero',
    unidad: 'horas',
    minimo: 0,
    maximo: 168,
    longitudMaxima: null,
    valor: '24',
    provisorio: true,
    actualizadoEn: null,
    actualizadoPor: null,
  },
  {
    clave: 'contacto-consultorio',
    descripcion: 'Contacto del consultorio que ve el paciente cuando no puede reservar online',
    tipo: 'texto',
    unidad: null,
    minimo: null,
    maximo: null,
    longitudMaxima: 300,
    valor: 'Llamanos al 011 5555-0000',
    provisorio: false,
    actualizadoEn: '2026-11-30T15:00:00Z',
    actualizadoPor: 1,
  },
]

export const SIN_AFECTADOS: ResultadoBloqueo = {
  bloqueo: {
    id: 40,
    ambito: 'CONSULTORIO',
    profesionalId: null,
    sillonId: null,
    inicio: '2026-12-24T08:00:00-03:00',
    fin: '2026-12-24T20:00:00-03:00',
    motivo: 'FERIADO',
    detalle: null,
    modificadoPor: 1,
    modificadoEn: '2026-12-02T12:00:00Z',
  },
  turnosAfectados: [],
}

export const CON_AFECTADOS: ResultadoBloqueo = {
  bloqueo: { ...SIN_AFECTADOS.bloqueo, id: 41, ambito: 'PROFESIONAL', profesionalId: 10, motivo: 'AUSENCIA' },
  turnosAfectados: [
    { turnoId: 501, inicio: '2026-12-10T09:00:00-03:00', fin: '2026-12-10T09:30:00-03:00', profesionalId: 10, sillonId: 1 },
    { turnoId: 502, inicio: '2026-12-10T11:00:00-03:00', fin: '2026-12-10T12:00:00-03:00', profesionalId: 10, sillonId: 2 },
  ],
}

type Manejadores = Record<string, Manejador>

/** API simulada de la configuración con el administrador ingresado. */
export function apiDeConfiguracion(extra: Manejadores = {}): Manejadores {
  return {
    'GET /api/auth/yo': { status: 200, cuerpo: ADMIN },
    'GET /api/profesionales': { status: 200, cuerpo: PROFESIONALES },
    'GET /api/sillones': { status: 200, cuerpo: SILLONES },
    'GET /api/profesionales/10/horarios': { status: 200, cuerpo: HORARIOS_LAURA },
    'GET /api/bloqueos': { status: 200, cuerpo: [] },
    'GET /api/parametros': { status: 200, cuerpo: PARAMETROS },
    'GET /api/publico/reglas-reserva': { status: 200, cuerpo: { anticipacionMinimaHoras: 24, diasMaximosConsulta: 14 } },
    ...extra,
  }
}
