import type { Rol } from '../auth/sesion'

/**
 * Motor conversacional de Aura (C-26, design D7c; spec asistente-virtual). Funciona con reglas en TypeScript, sin LLM
 * ni pedidos: normaliza el texto, reconoce la intención, recuerda el tema y la prestación de la charla y propone
 * sugerencias según el tema. Es una función pura: los datos reales (prestaciones, profesionales, agenda) los busca la
 * UI al mostrar la respuesta, y lo que se escribe nunca sale del navegador (Ley 25.326).
 */

export type Modo = 'paciente' | 'panel'

export type TemaDelPanel =
  | 'resumen-hoy'
  | 'cargar-turno'
  | 'sobreturno'
  | 'bloqueo'
  | 'horarios'
  | 'lista-espera'
  | 'asistencia'
  | 'ausentismo'
  | 'configuracion'
  | 'agenda'
  | 'guia'

type Simple =
  | 'horario'
  | 'anticipacion'
  | 'confirmar'
  | 'cancelar'
  | 'reprogramar'
  | 'gestionar'
  | 'lista-espera'
  | 'privacidad'
  | 'contacto'
  | 'saludo'
  | 'agradecimiento'
  | 'despedida'

/** Qué tiene que mostrar Aura. La UI lo dibuja con los datos vigentes. */
export type Respuesta =
  | { tipo: Simple }
  | { tipo: 'prestaciones'; prestacionId: number | null }
  | { tipo: 'profesionales'; prestacionId: number | null }
  | { tipo: 'elegir-prestacion'; reintento: boolean }
  | { tipo: 'reservar'; prestacionId: number | null }
  | { tipo: 'no-entendi'; intentos: number }
  | { tipo: 'panel'; tema: TemaDelPanel }

/** Memoria de la charla: vive solo en el estado del componente y se olvida al cerrar o limpiar el chat. */
export interface Contexto {
  /** Tipo de la última respuesta (el tema de conversación). */
  tema: Respuesta['tipo'] | null
  /** Última prestación de la que se habló, para "¿y cuánto dura?" o "¿y quién la hace?". */
  prestacionId: number | null
  /** Reserva guiada: Aura preguntó qué prestación necesita. */
  esperando: 'prestacion' | null
  /** Respuestas seguidas que no entendió. */
  sinEntender: number
}

export const CONTEXTO_INICIAL: Contexto = { tema: null, prestacionId: null, esperando: null, sinEntender: 0 }

export interface PrestacionConocida {
  id: number
  nombre: string
}

export interface Entorno {
  modo: Modo
  /** Prestaciones públicas vigentes (vacío mientras cargan o en el panel). */
  prestaciones: readonly PrestacionConocida[]
  rol?: Rol
}

export interface Turno {
  respuesta: Respuesta
  contexto: Contexto
  sugerencias: string[]
}

/** Abreviaturas y modismos de chat que se reemplazan por la palabra completa. */
const VARIANTES: Record<string, string> = {
  q: 'que',
  k: 'que',
  xq: 'porque',
  pq: 'porque',
  porq: 'porque',
  x: 'por',
  tb: 'tambien',
  tmb: 'tambien',
  dr: 'doctor',
  dra: 'doctora',
  odonto: 'odontologo',
  wpp: 'whatsapp',
  wsp: 'whatsapp',
  tel: 'telefono',
  cel: 'celular',
  turnito: 'turno',
}

/** Minúsculas, sin tildes ni signos, sin letras estiradas ("holaaa") y con las abreviaturas de chat resueltas. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/([a-z])\1{2,}/g, '$1')
    .replace(/\bk(?=[ei])/g, 'qu')
    .split(/\s+/)
    .filter((palabra) => palabra !== '')
    .map((palabra) => VARIANTES[palabra] ?? palabra)
    .join(' ')
}

/** Familias de palabras con las que la gente nombra cada tratamiento; se buscan también en el nombre real. */
const FAMILIAS_DE_PRESTACION: RegExp[] = [
  /limpi|profilax|sarro/,
  /conducto|endodon|nervio/,
  /ortodon|bracket|aparat/,
  /blanque|dientes (mas )?blancos/,
  /resina|restaura|arregl|caries|empast|obtura|tapad/,
  /diagnost|chequeo|control general|revision|primera consulta|consulta (general|odontologica|de control)/,
  /extrac|sacar(me)? (una |la |el |un )?(muela|diente)/,
  /implant/,
  /protesis|corona|dentadura/,
]

/** Prestación real que menciona el texto, por su nombre o por cómo se la suele llamar. */
export function prestacionMencionada(texto: string, prestaciones: readonly PrestacionConocida[]): PrestacionConocida | null {
  const limpio = normalizar(texto)
  const porNombre = prestaciones.find((prestacion) => limpio.includes(normalizar(prestacion.nombre)))
  if (porNombre !== undefined) {
    return porNombre
  }
  for (const familia of FAMILIAS_DE_PRESTACION) {
    if (familia.test(limpio)) {
      const encontrada = prestaciones.find((prestacion) => familia.test(normalizar(prestacion.nombre)))
      if (encontrada !== undefined) {
        return encontrada
      }
    }
  }
  return null
}

type IntencionDelPaciente =
  | Exclude<Simple, 'saludo' | 'agradecimiento' | 'despedida'>
  | 'profesionales'
  | 'reservar'
  | 'duracion'
  | 'prestaciones'

/** Reglas del portal, en orden: la primera que coincide gana. */
const REGLAS_DEL_PACIENTE: [IntencionDelPaciente, RegExp][] = [
  ['privacidad', /privacidad|datos personales|mis datos|ley 25|25 ?326|borr\w* (mis )?datos/],
  ['lista-espera', /lista de espera|anot\w* en (una |la )?lista|no (hay|encuentro|consigo|quedan) (turnos|horarios?|lugar)|avis\w* si se libera/],
  ['anticipacion', /anticipa|cuant[oa]s? (horas|dias) antes|con cuanto tiempo|hasta cuando puedo|plazo/],
  ['reprogramar', /reprogram|cambi\w* (el |mi |de )?(turno|horario|dia|fecha)|mov\w* (el |mi )?turno|pasar (el |mi )?turno|postergar/],
  ['cancelar', /cancel|anul|no (voy|puedo) (a )?(poder )?(ir|asistir)|dar de baja|suspend/],
  ['confirmar', /confirm/],
  ['contacto', /contacto|telefono|celular|llam|whatsapp|mail|correo|direccion|donde (queda|estan|quedan)|ubicacion|comunic/],
  [
    'profesionales',
    /quien(es)? (me )?(atiende|atienden|trabaja|trabajan|hace|hacen|realiza)|profesional|odontolog|dentista|doctor|especialista|\b(lo|la) (hace|hacen|realiza)\b/,
  ],
  [
    'reservar',
    /reserv|sac\w* (un )?turno|ped\w* (un )?turno|turno nuevo|agend|atenderme|atiendan|(necesito|quiero|busco) (un )?turno|turno para|(hay|tienen|quedan) turnos|turnos? (libres?|disponibles?)|disponibilidad|lugar para/,
  ],
  ['duracion', /dura|cuanto tiempo|minutos|demora|tarda/],
  ['prestaciones', /prestacion|tratamiento|servicio|que hacen|que ofrecen|que trabajos/],
  ['horario', /horario|atienden|abren|cierran|que dias|hora de atencion|sabado|domingo|feriado/],
  ['gestionar', /mi turno|tengo (un )?turno|ya reserve|ya saque/],
]

/** Reglas del panel, en orden: la primera que coincide gana. */
const REGLAS_DEL_PANEL: [TemaDelPanel, RegExp][] = [
  ['ausentismo', /ausentismo|indicador|estadistic|reporte/],
  ['sobreturno', /sobre ?turno|turno extra/],
  ['lista-espera', /lista de espera|en espera|anot\w* (a )?(alguien|un paciente|en la lista)/],
  ['bloqueo', /bloque|feriado|vacacion|licencia|no (va a )?atend|dia libre|congreso|cerrar la agenda/],
  ['asistencia', /asistio|asistencia|ausente|no vino|presente/],
  ['configuracion', /configuracion|parametro|anticipacion|ventana de reserva|recordatorio/],
  ['horarios', /horario|franja|dias de atencion/],
  ['resumen-hoy', /hoy|resumen|cuantos (turnos|pacientes)|pendientes|confirmados|como viene el dia/],
  ['cargar-turno', /carg\w* (un )?turno|nuevo turno|turno nuevo|dar (un )?turno|agend\w* (a )?(un )?paciente|reserv\w* (un )?turno/],
  ['guia', /guia|manual|ayuda|como (se )?usa|tutorial|recorrido/],
  ['agenda', /agenda|turnos|calendario/],
]

const SALUDO = /^(hola|buen(as|os)?( dias?| tardes?| noches?)?|hey|que tal|como (estas|andas|va))\b/
const AGRADECIMIENTO = /gracias|genial|muy amable|excelente|barbaro|joya|buenisimo/
const DESPEDIDA = /chau|adios|hasta (luego|pronto|manana)|nos vemos/
const AFIRMACION = /^(si|dale|ok|okey|bueno|claro|de una|me interesa|quiero)\b/
const SIN_PREFERENCIA = /no (se|lo se|estoy segur)|cualquiera|ninguna|ni idea|otra cosa/
/** "¿y quién la hace?": la pregunta se refiere a la prestación de la que se venía hablando. */
const REFERENCIA = /^y |\b(lo|la) (hace|hacen|realiza)\b|\besa\b|\bese\b/

/** Temas tras los que un "sí" se entiende como "quiero reservar". */
const OFRECEN_RESERVA: Respuesta['tipo'][] = ['prestaciones', 'profesionales', 'horario', 'anticipacion']

/** Qué puede hacer cada rol en el panel (el backend y las rutas lo vuelven a verificar). */
export const ROLES_POR_TEMA: Record<TemaDelPanel, Rol[]> = {
  'resumen-hoy': ['administrador', 'recepcion', 'profesional'],
  agenda: ['administrador', 'recepcion', 'profesional'],
  asistencia: ['administrador', 'recepcion', 'profesional'],
  ausentismo: ['administrador', 'recepcion', 'profesional'],
  guia: ['administrador', 'recepcion', 'profesional'],
  'cargar-turno': ['administrador', 'recepcion'],
  sobreturno: ['administrador', 'recepcion'],
  'lista-espera': ['administrador', 'recepcion'],
  bloqueo: ['administrador'],
  horarios: ['administrador'],
  configuracion: ['administrador'],
}

const SUGERENCIA = {
  turno: 'Quiero sacar un turno',
  tratamientos: '¿Qué tratamientos hacen?',
  quien: '¿Quién atiende?',
  horario: '¿En qué horario atienden?',
  tengoTurno: 'Ya tengo un turno',
  espera: '¿Me anotan en la lista de espera?',
  anticipacion: '¿Con cuánta anticipación reservo?',
  confirmar: '¿Cómo confirmo mi turno?',
  cancelar: '¿Cómo cancelo mi turno?',
  reprogramar: '¿Cómo reprogramo mi turno?',
  contacto: 'Contacto del consultorio',
  datos: '¿Qué hacen con mis datos?',
} as const

const INICIALES_DEL_PACIENTE = [SUGERENCIA.turno, SUGERENCIA.tratamientos, SUGERENCIA.quien, SUGERENCIA.horario, SUGERENCIA.tengoTurno, SUGERENCIA.espera]
const DE_MI_TURNO = [SUGERENCIA.confirmar, SUGERENCIA.cancelar, SUGERENCIA.reprogramar, SUGERENCIA.espera]

const SUGERENCIAS_DEL_PACIENTE: Partial<Record<Respuesta['tipo'], string[]>> = {
  prestaciones: [SUGERENCIA.turno, SUGERENCIA.quien, SUGERENCIA.anticipacion],
  profesionales: [SUGERENCIA.turno, SUGERENCIA.tratamientos, SUGERENCIA.anticipacion],
  horario: [SUGERENCIA.turno, SUGERENCIA.quien, SUGERENCIA.contacto],
  anticipacion: [SUGERENCIA.turno, SUGERENCIA.cancelar, SUGERENCIA.reprogramar],
  'elegir-prestacion': [SUGERENCIA.tratamientos, SUGERENCIA.quien, SUGERENCIA.anticipacion],
  reservar: [SUGERENCIA.anticipacion, SUGERENCIA.confirmar, SUGERENCIA.horario],
  gestionar: DE_MI_TURNO,
  confirmar: DE_MI_TURNO.filter((texto) => texto !== SUGERENCIA.confirmar),
  cancelar: DE_MI_TURNO.filter((texto) => texto !== SUGERENCIA.cancelar),
  reprogramar: DE_MI_TURNO.filter((texto) => texto !== SUGERENCIA.reprogramar),
  'lista-espera': [SUGERENCIA.turno, SUGERENCIA.contacto, SUGERENCIA.datos],
  contacto: [SUGERENCIA.turno, SUGERENCIA.horario, SUGERENCIA.tengoTurno],
}

const SUGERENCIA_DEL_PANEL: Record<TemaDelPanel, string> = {
  'resumen-hoy': '¿Cuántos turnos hay hoy?',
  agenda: 'Abrir la agenda',
  'cargar-turno': '¿Cómo cargo un turno?',
  sobreturno: '¿Cómo cargo un sobreturno?',
  'lista-espera': '¿Cómo agrego a alguien a la lista de espera?',
  asistencia: '¿Cómo marco una asistencia?',
  bloqueo: '¿Cómo bloqueo un feriado?',
  horarios: '¿Cómo cambio los horarios de atención?',
  ausentismo: 'Ver el ausentismo',
  configuracion: 'Configuración del consultorio',
  guia: 'Abrir la guía interactiva',
}

/** Orden en que se proponen los temas del panel. */
const PRIORIDAD_DEL_PANEL: TemaDelPanel[] = ['resumen-hoy', 'sobreturno', 'bloqueo', 'lista-espera', 'cargar-turno', 'asistencia', 'agenda', 'horarios', 'guia']

function sugerenciasDelPanel(rol: Rol, excepto: TemaDelPanel | null): string[] {
  return PRIORIDAD_DEL_PANEL.filter((tema) => tema !== excepto && ROLES_POR_TEMA[tema].includes(rol))
    .slice(0, 4)
    .map((tema) => SUGERENCIA_DEL_PANEL[tema])
}

/** Chips con los que arranca (o se reinicia) la charla. */
export function sugerenciasIniciales(modo: Modo, rol: Rol = 'administrador'): string[] {
  return modo === 'paciente' ? [...INICIALES_DEL_PACIENTE] : sugerenciasDelPanel(rol, null)
}

function sugerenciasPara(respuesta: Respuesta, entorno: Entorno): string[] {
  if (entorno.modo === 'panel') {
    return sugerenciasDelPanel(entorno.rol ?? 'administrador', respuesta.tipo === 'panel' ? respuesta.tema : null)
  }
  return [...(SUGERENCIAS_DEL_PACIENTE[respuesta.tipo] ?? INICIALES_DEL_PACIENTE)]
}

function primeraQueCoincide<T>(reglas: [T, RegExp][], texto: string): T | null {
  return reglas.find(([, patron]) => patron.test(texto))?.[0] ?? null
}

function cortesia(texto: string): Respuesta | null {
  if (DESPEDIDA.test(texto)) {
    return { tipo: 'despedida' }
  }
  if (AGRADECIMIENTO.test(texto)) {
    return { tipo: 'agradecimiento' }
  }
  return SALUDO.test(texto) ? { tipo: 'saludo' } : null
}

/** Respuesta del portal y la prestación que queda en la memoria de la charla. */
function delPaciente(texto: string, contexto: Contexto, entorno: Entorno): { respuesta: Respuesta | null; prestacionId: number | null } {
  const mencionada = prestacionMencionada(texto, entorno.prestaciones)?.id ?? null
  const recordada = mencionada ?? contexto.prestacionId
  const intencion = primeraQueCoincide(REGLAS_DEL_PACIENTE, texto)

  // Reserva guiada: Aura preguntó qué prestación necesita.
  if (contexto.esperando === 'prestacion' && (intencion === null || intencion === 'reservar')) {
    if (mencionada !== null) {
      return { respuesta: { tipo: 'reservar', prestacionId: mencionada }, prestacionId: mencionada }
    }
    if (SIN_PREFERENCIA.test(texto)) {
      return { respuesta: { tipo: 'reservar', prestacionId: null }, prestacionId: contexto.prestacionId }
    }
    if (intencion === null && cortesia(texto) === null) {
      return { respuesta: { tipo: 'elegir-prestacion', reintento: true }, prestacionId: contexto.prestacionId }
    }
  }

  switch (intencion) {
    case 'reservar':
      return mencionada !== null
        ? { respuesta: { tipo: 'reservar', prestacionId: mencionada }, prestacionId: mencionada }
        : { respuesta: { tipo: 'elegir-prestacion', reintento: false }, prestacionId: contexto.prestacionId }
    case 'profesionales': {
      const prestacionId = mencionada ?? (REFERENCIA.test(texto) ? contexto.prestacionId : null)
      return { respuesta: { tipo: 'profesionales', prestacionId }, prestacionId: prestacionId ?? contexto.prestacionId }
    }
    case 'duracion':
      return { respuesta: { tipo: 'prestaciones', prestacionId: recordada }, prestacionId: recordada }
    case 'prestaciones':
      return { respuesta: { tipo: 'prestaciones', prestacionId: mencionada }, prestacionId: recordada }
    case null:
      break
    default:
      return { respuesta: { tipo: intencion }, prestacionId: recordada }
  }

  if (mencionada !== null) {
    return { respuesta: { tipo: 'prestaciones', prestacionId: mencionada }, prestacionId: mencionada }
  }
  if (AFIRMACION.test(texto) && contexto.tema !== null && OFRECEN_RESERVA.includes(contexto.tema)) {
    return {
      respuesta: contexto.prestacionId !== null ? { tipo: 'reservar', prestacionId: contexto.prestacionId } : { tipo: 'elegir-prestacion', reintento: false },
      prestacionId: contexto.prestacionId,
    }
  }
  return { respuesta: cortesia(texto), prestacionId: contexto.prestacionId }
}

/** Un turno de la charla: qué responder, cómo queda la memoria y qué sugerir después. */
export function conversar(texto: string, contexto: Contexto, entorno: Entorno): Turno {
  const limpio = normalizar(texto)
  let respuesta: Respuesta | null
  let prestacionId = contexto.prestacionId

  if (entorno.modo === 'panel') {
    const tema = primeraQueCoincide(REGLAS_DEL_PANEL, limpio)
    respuesta = tema !== null ? { tipo: 'panel', tema } : cortesia(limpio)
  } else {
    const resultado = delPaciente(limpio, contexto, entorno)
    respuesta = resultado.respuesta
    prestacionId = resultado.prestacionId
  }

  const final: Respuesta = respuesta ?? { tipo: 'no-entendi', intentos: contexto.sinEntender + 1 }
  return {
    respuesta: final,
    contexto: {
      tema: final.tipo === 'no-entendi' ? contexto.tema : final.tipo,
      prestacionId,
      esperando: final.tipo === 'elegir-prestacion' ? 'prestacion' : null,
      sinEntender: final.tipo === 'no-entendi' ? final.intentos : 0,
    },
    sugerencias: sugerenciasPara(final, entorno),
  }
}
