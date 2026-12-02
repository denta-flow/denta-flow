/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base de la API (pública: queda en el bundle). Ej.: http://localhost:8080 */
  readonly VITE_API_BASE_URL?: string
  /** C-25: número de WhatsApp del consultorio, internacional (ej. 54911…). Vacío = sin botón flotante en la portada. */
  readonly VITE_WHATSAPP_CONSULTORIO?: string
  /** C-25: horario de atención que muestra la portada. Vacío = el horario del seed de demo. */
  readonly VITE_HORARIO_ATENCION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
