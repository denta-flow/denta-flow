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

/** Número de WhatsApp del consultorio solo con dígitos (formato `wa.me`), o null si no está configurado. */
export function whatsappDelConsultorio(): string | null {
  const digitos = (import.meta.env.VITE_WHATSAPP_CONSULTORIO ?? '').replace(/\D/g, '')
  return digitos.length >= 8 ? digitos : null
}

/**
 * Enlace `wa.me` con un mensaje prellenado (RN-NO-04: sin API ni envío automático). Sin número, WhatsApp deja elegir
 * el contacto, útil para que el paciente se guarde el comprobante.
 */
export function enlaceWhatsapp(numero: string | null, texto: string): string {
  return `https://wa.me/${numero ?? ''}?text=${encodeURIComponent(texto)}`
}
