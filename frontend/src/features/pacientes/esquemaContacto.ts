import { z } from 'zod'

/**
 * Contacto editable del paciente (C-27, design D5): las mismas reglas del alta del backend (teléfono de 8 a 15 dígitos
 * con un + opcional, ignorando espacios, guiones, puntos y paréntesis; email con dominio). El DNI no se edita.
 */
const SEPARADORES_DE_TELEFONO = /[\s\-().]/g

export const esquemaContacto = z.object({
  nombre: z.string().trim().min(1, 'Ingresá el nombre').max(100, 'Máximo 100 caracteres'),
  apellido: z.string().trim().min(1, 'Ingresá el apellido').max(100, 'Máximo 100 caracteres'),
  telefono: z
    .string()
    .trim()
    .min(1, 'Ingresá el teléfono')
    .refine((valor) => /^\+?\d{8,15}$/.test(valor.replace(SEPARADORES_DE_TELEFONO, '')), {
      message: 'El teléfono debe tener entre 8 y 15 dígitos',
    }),
  email: z
    .string()
    .trim()
    .min(1, 'Ingresá el email')
    .max(254, 'Máximo 254 caracteres')
    .regex(/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/, 'Ingresá un email válido'),
})

export type DatosContacto = z.infer<typeof esquemaContacto>
