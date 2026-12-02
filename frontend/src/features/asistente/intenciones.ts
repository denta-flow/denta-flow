/**
 * Motor de reglas del asistente (C-26, design D7). Reconoce la intención de una pregunta escrita con expresiones sobre
 * el texto normalizado: no usa un LLM ni hace pedidos, y el texto nunca sale del navegador (Ley 25.326). El orden de
 * las reglas importa: la primera que coincide gana.
 */

export type IntencionDelPaciente =
  | 'privacidad'
  | 'lista-espera'
  | 'anticipacion'
  | 'reprogramar'
  | 'cancelar'
  | 'confirmar'
  | 'reservar'
  | 'prestaciones'
  | 'horario'
  | 'contacto'

export type IntencionDelPanel = 'cargar-turno' | 'lista-espera' | 'horarios' | 'guia' | 'resumen' | 'agenda'

const REGLAS_DEL_PACIENTE: [IntencionDelPaciente, RegExp][] = [
  ['privacidad', /privacidad|datos personales|mis datos|ley 25|25 ?326|borr\w* (mis )?datos/],
  ['lista-espera', /lista de espera|anot\w* en (una |la )?lista|no hay (turnos|horarios|lugar)/],
  ['anticipacion', /anticipa|cuant[oa]s? (horas|dias) antes|con cuanto tiempo|hasta cuando|plazo/],
  ['reprogramar', /reprogram|cambi\w* (el |mi )?(turno|horario|dia)|mover (el |mi )?turno|otro dia/],
  ['cancelar', /cancel|anul|no (voy|puedo) (a )?(poder )?ir|dar de baja/],
  ['confirmar', /confirm/],
  ['reservar', /reserv|sac\w* (un )?turno|pedi\w* (un )?turno|turno nuevo|agendar/],
  ['prestaciones', /prestacion|tratamiento|servicio|dura|limpieza|blanqueamiento|ortodoncia|endodoncia|conducto|resina|caries/],
  ['horario', /horario|atienden|abren|que dias|hora de atencion/],
  ['contacto', /contacto|telefono|llam|whatsapp|mail|direccion|donde queda|comunic/],
]

const REGLAS_DEL_PANEL: [IntencionDelPanel, RegExp][] = [
  ['cargar-turno', /sobreturno|carg\w* (un )?turno|nuevo turno|dar (un )?turno/],
  ['lista-espera', /lista de espera|espera/],
  ['horarios', /horario|bloqueo|feriado|vacacion|franja/],
  ['guia', /guia|manual|ayuda|como (se )?usa|tutorial/],
  ['resumen', /hoy|resumen|cuantos turnos/],
  ['agenda', /agenda|turnos/],
]

/** Minúsculas, sin tildes ni signos y con los espacios colapsados. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function reconocer<T>(reglas: [T, RegExp][], texto: string): T | null {
  const limpio = normalizar(texto)
  if (limpio === '') {
    return null
  }
  return reglas.find(([, patron]) => patron.test(limpio))?.[0] ?? null
}

export function intencionDelPaciente(texto: string): IntencionDelPaciente | null {
  return reconocer(REGLAS_DEL_PACIENTE, texto)
}

export function intencionDelPanel(texto: string): IntencionDelPanel | null {
  return reconocer(REGLAS_DEL_PANEL, texto)
}
