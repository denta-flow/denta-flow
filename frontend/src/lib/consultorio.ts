/**
 * Datos públicos del consultorio que no salen de la API (C-25, design D6). Son variables de Vite: quedan en el bundle,
 * así que nunca van secretos acá. Se leen en cada llamado para que los tests puedan cambiarlas con `vi.stubEnv`.
 */

/** Horario del seed de demo; cada consultorio lo cambia con `VITE_HORARIO_ATENCION`. */
export const HORARIO_POR_DEFECTO = 'Lunes a viernes, de 9 a 13 y de 14 a 18 h'

export function horarioDeAtencion(): string {
  const configurado = import.meta.env.VITE_HORARIO_ATENCION?.trim()
  return configurado ? configurado : HORARIO_POR_DEFECTO
}

const SEPARADORES = /[\s\-().]/g
const PREFIJO_CELULAR_ARGENTINO = '549'
const DIGITOS_NACIONALES = 10

/**
 * Dígitos para `wa.me` (C-30, design D5), con las mismas reglas que `TelefonoWhatsapp` del backend: quita espacios,
 * guiones, puntos y paréntesis; con `+` o `00` es internacional; un número argentino (`54`, con o sin `9`, o el formato
 * nacional con `0` y `15` opcionales) queda como `549` + área + número. Otro país, de 8 a 15 dígitos, queda tal cual.
 * Lo que no encaja devuelve null.
 */
export function normalizarNumeroWhatsapp(valor: string | null | undefined): string | null {
  const limpio = (valor ?? '').replace(SEPARADORES, '')
  const internacional = limpio.startsWith('+') || limpio.startsWith('00')
  const digitos = limpio.startsWith('+') ? limpio.slice(1) : limpio.startsWith('00') ? limpio.slice(2) : limpio
  if (!/^\d+$/.test(digitos) || /^(\d)\1*$/.test(digitos)) {
    return null
  }
  if (internacional || (digitos.startsWith('54') && (digitos.length === 12 || digitos.length === 13))) {
    if (digitos.startsWith('54')) {
      return argentinoDesdeInternacional(digitos.slice(2))
    }
    return digitos.length >= 8 && digitos.length <= 15 ? digitos : null
  }
  return conPrefijoArgentino(desdeNacional(digitos))
}

function argentinoDesdeInternacional(resto: string): string | null {
  if (resto.startsWith('9')) {
    return resto.length === DIGITOS_NACIONALES + 1 ? PREFIJO_CELULAR_ARGENTINO + resto.slice(1) : null
  }
  return conPrefijoArgentino(desdeNacional(resto))
}

function desdeNacional(digitos: string): string | null {
  const sinCero = digitos.startsWith('0') ? digitos.slice(1) : digitos
  if (sinCero.length === DIGITOS_NACIONALES) {
    return sinCero
  }
  if (sinCero.length === DIGITOS_NACIONALES + 2) {
    // El 15 de celular sigue al código de área: 2 dígitos si es 11; si no, 3 o 4.
    const largosDeArea = sinCero.startsWith('11') ? [2] : [3, 4]
    const largo = largosDeArea.find((l) => sinCero.startsWith('15', l))
    return largo === undefined ? null : sinCero.slice(0, largo) + sinCero.slice(largo + 2)
  }
  return null
}

function conPrefijoArgentino(nacional: string | null): string | null {
  return nacional === null ? null : PREFIJO_CELULAR_ARGENTINO + nacional
}

/** Número de WhatsApp del consultorio normalizado para `wa.me`, o null si está vacío o es inválido. */
export function whatsappDelConsultorio(): string | null {
  return normalizarNumeroWhatsapp(import.meta.env.VITE_WHATSAPP_CONSULTORIO)
}

/**
 * Enlace `wa.me` con un mensaje prellenado (RN-NO-04: sin API ni envío automático), con el número normalizado y el
 * texto codificado (espacios como `%20`). Sin número válido, WhatsApp deja elegir el contacto, útil para que el
 * paciente se guarde el comprobante.
 */
export function enlaceWhatsapp(numero: string | null, texto: string): string {
  return `https://wa.me/${normalizarNumeroWhatsapp(numero) ?? ''}?text=${encodeURIComponent(texto)}`
}

/** El panel solo abre enlaces de WhatsApp (C-30, spec mensajes-whatsapp "El panel solo abre enlaces de WhatsApp"). */
export function esEnlaceWhatsapp(enlace: string | null | undefined): enlace is string {
  return typeof enlace === 'string' && enlace.startsWith('https://wa.me/')
}
