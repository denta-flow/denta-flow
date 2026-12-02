import { describe, expect, it } from 'vitest'
import { intencionDelPanel, intencionDelPaciente, normalizar } from './intenciones'

/** Motor de reglas del asistente (C-26, design D7): sin LLM ni pedidos, tolera tildes, mayúsculas y signos. */
describe('intenciones del asistente', () => {
  it('normaliza tildes, mayúsculas y signos', () => {
    expect(normalizar('  ¿Cuánta ANTICIPACIÓN necesito?  ')).toBe('cuanta anticipacion necesito')
  })

  it.each([
    ['quiero cancelar mi turno', 'cancelar'],
    ['No voy a poder ir, ¿lo anulo?', 'cancelar'],
    ['¿Puedo reprogramar para otro día?', 'reprogramar'],
    ['quiero cambiar mi turno', 'reprogramar'],
    ['¿Cómo confirmo el turno?', 'confirmar'],
    ['¿Con cuánta anticipación puedo cancelar?', 'anticipacion'],
    ['cuantas horas antes tengo que reservar', 'anticipacion'],
    ['Quiero sacar un turno', 'reservar'],
    ['¿Qué tratamientos hacen?', 'prestaciones'],
    ['cuánto dura una limpieza', 'prestaciones'],
    ['¿En qué horario atienden?', 'horario'],
    ['Necesito el teléfono del consultorio', 'contacto'],
    ['¿Qué hacen con mis datos personales?', 'privacidad'],
    ['no hay turnos, ¿me anotan en lista de espera?', 'lista-espera'],
  ])('"%s" → %s', (texto, esperada) => {
    expect(intencionDelPaciente(texto)).toBe(esperada)
  })

  it('devuelve null si no reconoce la pregunta', () => {
    expect(intencionDelPaciente('me gusta el fútbol')).toBeNull()
    expect(intencionDelPaciente('   ')).toBeNull()
  })

  it.each([
    ['cargar un sobreturno', 'cargar-turno'],
    ['nuevo turno para un paciente', 'cargar-turno'],
    ['ver la lista de espera', 'lista-espera'],
    ['cargar un feriado', 'horarios'],
    ['bloqueo por vacaciones', 'horarios'],
    ['¿Cómo se usa? necesito la guía', 'guia'],
    ['¿cuántos turnos hay hoy?', 'resumen'],
    ['abrir la agenda', 'agenda'],
  ])('panel: "%s" → %s', (texto, esperada) => {
    expect(intencionDelPanel(texto)).toBe(esperada)
  })
})
