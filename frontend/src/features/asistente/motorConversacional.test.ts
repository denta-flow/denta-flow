import { describe, expect, it } from 'vitest'
import {
  CONTEXTO_INICIAL,
  conversar,
  normalizar,
  prestacionMencionada,
  sugerenciasIniciales,
  type Contexto,
  type Entorno,
  type Respuesta,
} from './motorConversacional'

/**
 * Motor conversacional de Aura (C-26, spec asistente-virtual): reglas en TypeScript, sin LLM ni pedidos. Normaliza el
 * texto, reconoce la intención, recuerda el tema y la prestación de la charla y propone sugerencias según el tema.
 */

const PRESTACIONES = [
  { id: 1, nombre: 'Consulta y Diagnóstico' },
  { id: 2, nombre: 'Limpieza Dental y Profilaxis' },
  { id: 3, nombre: 'Restauración con Resina' },
  { id: 4, nombre: 'Endodoncia / Conducto' },
  { id: 5, nombre: 'Blanqueamiento Dental' },
  { id: 6, nombre: 'Control de Ortodoncia' },
]

const PACIENTE: Entorno = { modo: 'paciente', prestaciones: PRESTACIONES }
const PANEL: Entorno = { modo: 'panel', prestaciones: [] }

/** Encadena varios mensajes y devuelve la última respuesta y el contexto acumulado. */
function charla(entorno: Entorno, ...textos: string[]): { respuesta: Respuesta; contexto: Contexto; sugerencias: string[] } {
  let contexto = CONTEXTO_INICIAL
  let ultimo = conversar(textos[0], contexto, entorno)
  for (const texto of textos) {
    ultimo = conversar(texto, contexto, entorno)
    contexto = ultimo.contexto
  }
  return ultimo
}

describe('motor conversacional de Aura — normalización', () => {
  it('quita tildes, mayúsculas, signos y espacios de más', () => {
    expect(normalizar('  ¿Cuánta ANTICIPACIÓN   necesito?!  ')).toBe('cuanta anticipacion necesito')
  })

  it('tolera variantes de escritura habituales', () => {
    expect(normalizar('q dias atienden xq necesito turno')).toBe('que dias atienden porque necesito turno')
    expect(normalizar('Holaaa, kiero un turnooo')).toBe('hola quiero un turno')
  })
})

describe('motor conversacional de Aura — prestaciones', () => {
  it.each([
    ['me quiero hacer una limpieza', 2],
    ['cuánto sale un tratamiento de conducto', 4],
    ['necesito un arreglo por una caries', 3],
    ['tengo brackets, ¿hacen controles de ortodoncia?', 6],
    ['quiero blanquear los dientes', 5],
    ['Restauración con Resina', 3],
  ])('"%s" menciona la prestación %i', (texto, id) => {
    expect(prestacionMencionada(texto, PRESTACIONES)?.id).toBe(id)
  })

  it('no confunde "sacar un turno" ni "tengo una consulta" con una prestación', () => {
    expect(prestacionMencionada('quiero sacar un turno', PRESTACIONES)).toBeNull()
    expect(prestacionMencionada('hola, tengo una consulta', PRESTACIONES)).toBeNull()
  })

  it('"¿qué tratamientos hacen?" lista las prestaciones reales', () => {
    expect(charla(PACIENTE, '¿Qué tratamientos hacen?').respuesta).toEqual({ tipo: 'prestaciones', prestacionId: null })
  })

  it('"¿cuánto dura una limpieza?" destaca esa prestación y la recuerda', () => {
    const { respuesta, contexto } = charla(PACIENTE, '¿cuánto dura una limpieza?')
    expect(respuesta).toEqual({ tipo: 'prestaciones', prestacionId: 2 })
    expect(contexto.prestacionId).toBe(2)
  })
})

describe('motor conversacional de Aura — profesionales y horarios', () => {
  it.each(['¿Quién atiende?', 'qué especialistas hay', '¿En qué horarios trabajan los odontólogos?'])('"%s" responde con los profesionales', (texto) => {
    expect(charla(PACIENTE, texto).respuesta).toEqual({ tipo: 'profesionales', prestacionId: null })
  })

  it('recuerda la prestación de la charla: "¿y quién la hace?"', () => {
    expect(charla(PACIENTE, 'cuánto dura el conducto', '¿y quién lo hace?').respuesta).toEqual({ tipo: 'profesionales', prestacionId: 4 })
  })

  it('"¿y cuánto dura?" usa la prestación de la que se venía hablando', () => {
    expect(charla(PACIENTE, '¿quién hace blanqueamiento?', '¿y cuánto dura?').respuesta).toEqual({ tipo: 'prestaciones', prestacionId: 5 })
  })

  it('el horario y la anticipación tienen su propia respuesta', () => {
    expect(charla(PACIENTE, '¿abren los sábados?').respuesta).toEqual({ tipo: 'horario' })
    expect(charla(PACIENTE, '¿Con cuánta anticipación puedo cancelar?').respuesta).toEqual({ tipo: 'anticipacion' })
  })
})

describe('motor conversacional de Aura — reserva guiada', () => {
  it.each(['quiero sacar un turno', 'Necesito atenderme', '¿hay turnos libres?', 'kiero reservar'])('"%s" pregunta qué prestación necesita', (texto) => {
    const { respuesta, contexto } = charla(PACIENTE, texto)
    expect(respuesta).toEqual({ tipo: 'elegir-prestacion', reintento: false })
    expect(contexto.esperando).toBe('prestacion')
  })

  it('con la prestación elegida entrega el acceso a la reserva y cierra el flujo', () => {
    const { respuesta, contexto } = charla(PACIENTE, 'quiero sacar un turno', 'Limpieza Dental y Profilaxis')
    expect(respuesta).toEqual({ tipo: 'reservar', prestacionId: 2 })
    expect(contexto.esperando).toBeNull()
  })

  it('si pide turno nombrando la prestación va directo al acceso', () => {
    expect(charla(PACIENTE, 'quiero un turno para blanqueamiento').respuesta).toEqual({ tipo: 'reservar', prestacionId: 5 })
  })

  it('"no sé" durante el flujo lleva a la reserva sin prestación elegida', () => {
    expect(charla(PACIENTE, 'necesito un turno', 'no sé cuál').respuesta).toEqual({ tipo: 'reservar', prestacionId: null })
  })

  it('si la respuesta no es una prestación vuelve a preguntar con calidez', () => {
    const { respuesta, contexto } = charla(PACIENTE, 'necesito un turno', 'mmm')
    expect(respuesta).toEqual({ tipo: 'elegir-prestacion', reintento: true })
    expect(contexto.esperando).toBe('prestacion')
  })

  it('si cambia de tema durante el flujo, responde el tema nuevo', () => {
    const { respuesta, contexto } = charla(PACIENTE, 'necesito un turno', '¿cuál es el teléfono?')
    expect(respuesta).toEqual({ tipo: 'contacto' })
    expect(contexto.esperando).toBeNull()
  })

  it('un "sí" después de hablar de una prestación ofrece reservarla', () => {
    expect(charla(PACIENTE, 'cuánto dura la limpieza', 'sí, dale').respuesta).toEqual({ tipo: 'reservar', prestacionId: 2 })
  })
})

describe('motor conversacional de Aura — turnos existentes y lista de espera', () => {
  it.each([
    ['¿Cómo confirmo mi turno?', 'confirmar'],
    ['no voy a poder ir, quiero cancelar', 'cancelar'],
    ['quiero cambiar mi turno para otro día', 'reprogramar'],
    ['ya tengo un turno', 'gestionar'],
    ['no hay turnos, ¿me anotan en la lista de espera?', 'lista-espera'],
    ['¿Qué hacen con mis datos personales?', 'privacidad'],
    ['necesito el whatsapp del consultorio', 'contacto'],
  ] as const)('"%s" → %s', (texto, tipo) => {
    expect(charla(PACIENTE, texto).respuesta).toEqual({ tipo })
  })
})

describe('motor conversacional de Aura — cortesía y fallback', () => {
  it('saluda, agradece y se despide', () => {
    expect(charla(PACIENTE, 'Hola!').respuesta).toEqual({ tipo: 'saludo' })
    expect(charla(PACIENTE, 'muchas gracias').respuesta).toEqual({ tipo: 'agradecimiento' })
    expect(charla(PACIENTE, 'chau').respuesta).toEqual({ tipo: 'despedida' })
  })

  it('un saludo con una pregunta responde la pregunta', () => {
    expect(charla(PACIENTE, 'hola, ¿qué tratamientos hacen?').respuesta).toEqual({ tipo: 'prestaciones', prestacionId: null })
  })

  it('fuera de dominio responde con empatía y cuenta los intentos', () => {
    expect(charla(PACIENTE, 'me gusta el fútbol').respuesta).toEqual({ tipo: 'no-entendi', intentos: 1 })
    expect(charla(PACIENTE, 'me gusta el fútbol', '¿y el clima?').respuesta).toEqual({ tipo: 'no-entendi', intentos: 2 })
    expect(charla(PACIENTE, 'me gusta el fútbol', 'horario').contexto.sinEntender).toBe(0)
  })
})

describe('motor conversacional de Aura — sugerencias dinámicas', () => {
  it('arranca con sugerencias del paciente y del panel', () => {
    expect(sugerenciasIniciales('paciente')).toContain('Quiero sacar un turno')
    expect(sugerenciasIniciales('panel')).toContain('¿Cuántos turnos hay hoy?')
  })

  it('cambian según el tema conversado', () => {
    const prestaciones = charla(PACIENTE, '¿qué tratamientos hacen?').sugerencias
    expect(prestaciones).toContain('¿Quién atiende?')
    expect(prestaciones).not.toContain('¿Qué tratamientos hacen?')
    expect(charla(PACIENTE, 'quiero cancelar').sugerencias).toContain('¿Me anotan en la lista de espera?')
  })

  it('cada sugerencia se entiende por el mismo motor', () => {
    const temas = [...sugerenciasIniciales('paciente'), ...charla(PACIENTE, 'quiero cancelar').sugerencias].map(
      (sugerencia) => charla(PACIENTE, sugerencia).respuesta.tipo,
    )
    expect(temas).not.toContain('no-entendi')
    const delPanel = sugerenciasIniciales('panel').map((sugerencia) => charla(PANEL, sugerencia).respuesta.tipo)
    expect(delPanel).not.toContain('no-entendi')
  })
})

describe('motor conversacional de Aura — modo operativo del panel', () => {
  it.each([
    ['¿Cuántos turnos hay hoy?', 'resumen-hoy'],
    ['¿cuántos pendientes tenemos?', 'resumen-hoy'],
    ['¿Cómo cargo un sobreturno?', 'sobreturno'],
    ['necesito cargar un turno nuevo', 'cargar-turno'],
    ['¿Cómo bloqueo un feriado?', 'bloqueo'],
    ['la doctora se va de vacaciones', 'bloqueo'],
    ['¿Cómo agrego alguien a lista de espera?', 'lista-espera'],
    ['quiero cambiar las franjas de horario', 'horarios'],
    ['¿cómo marco que el paciente no vino?', 'asistencia'],
    ['ver los indicadores de ausentismo', 'ausentismo'],
    ['cambiar la anticipación mínima', 'configuracion'],
    ['abrir la agenda', 'agenda'],
    ['¿cómo se usa? quiero la guía', 'guia'],
  ] as const)('"%s" → %s', (texto, tema) => {
    expect(charla(PANEL, texto).respuesta).toEqual({ tipo: 'panel', tema })
  })

  it('en el panel también saluda y tiene fallback propio', () => {
    expect(charla(PANEL, 'buenas tardes').respuesta).toEqual({ tipo: 'saludo' })
    expect(charla(PANEL, 'qué lindo día').respuesta).toEqual({ tipo: 'no-entendi', intentos: 1 })
  })
})
