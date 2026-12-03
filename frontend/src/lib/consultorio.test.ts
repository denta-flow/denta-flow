import { afterEach, describe, expect, it, vi } from 'vitest'
import { enlaceWhatsapp, esEnlaceWhatsapp, normalizarNumeroWhatsapp, whatsappDelConsultorio } from './consultorio'

/**
 * C-30 (design D5): el número del consultorio se normaliza con las mismas reglas que el teléfono del paciente en el
 * backend (spec mensajes-whatsapp "Teléfono normalizado al formato argentino de WhatsApp" y spec identidad-visual
 * "Botón flotante de WhatsApp en la portada").
 */
describe('normalizarNumeroWhatsapp', () => {
  it.each([
    ['5491100000000', '5491100000000'],
    ['+54 9 (11) 5555-0000', '5491155550000'],
    ['0054 9 11 5555 0000', '5491155550000'],
    ['+54 11 5555-0000', '5491155550000'],
    ['+542615550000', '5492615550000'],
    ['011 15 5555-0000', '5491155550000'],
    ['(0261) 15-555-0000', '5492615550000'],
    ['2615550000', '5492615550000'],
    ['549.2954.555.000', '5492954555000'],
    ['+598 99 123 456', '59899123456'],
  ])('%s → %s', (entrada, esperado) => {
    expect(normalizarNumeroWhatsapp(entrada)).toBe(esperado)
  })

  it.each([[''], ['   '], ['consultar'], ['11-5555'], ['+54 9 11 5555'], ['00000000'], ['1111111111'], ['+12'], ['54911abc0000']])(
    '"%s" no es un número utilizable',
    (entrada) => {
      expect(normalizarNumeroWhatsapp(entrada)).toBeNull()
    },
  )

  it('sin valor devuelve null', () => {
    expect(normalizarNumeroWhatsapp(undefined)).toBeNull()
  })
})

describe('whatsappDelConsultorio', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('normaliza el número configurado', () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '011 15 5555-0000')
    expect(whatsappDelConsultorio()).toBe('5491155550000')
  })

  it('vacío o inválido devuelve null', () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '')
    expect(whatsappDelConsultorio()).toBeNull()
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', 'consultar')
    expect(whatsappDelConsultorio()).toBeNull()
  })
})

describe('enlaceWhatsapp', () => {
  it('arma wa.me con el número normalizado y el texto codificado con %20', () => {
    expect(enlaceWhatsapp('+54 9 11 5555-0000', '¿Venís? Turno #2 & más')).toBe(
      'https://wa.me/5491155550000?text=%C2%BFVen%C3%ADs%3F%20Turno%20%232%20%26%20m%C3%A1s',
    )
  })

  it('sin número (o con uno inválido) deja elegir el contacto', () => {
    expect(enlaceWhatsapp(null, 'Hola')).toBe('https://wa.me/?text=Hola')
    expect(enlaceWhatsapp('consultar', 'Hola')).toBe('https://wa.me/?text=Hola')
  })
})

describe('esEnlaceWhatsapp', () => {
  it.each([
    ['https://wa.me/5491155550000?text=Hola', true],
    ['https://wa.me/?text=Hola', true],
    ['http://wa.me/5491155550000', false],
    ['https://wa.me.example.com/549', false],
    ['javascript:alert(1)', false],
    ['', false],
    [null, false],
  ])('%s → %s', (enlace, esperado) => {
    expect(esEnlaceWhatsapp(enlace)).toBe(esperado)
  })
})
