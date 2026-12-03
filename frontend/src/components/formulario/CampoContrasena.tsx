import { forwardRef, useId, useState, type ComponentPropsWithoutRef, type KeyboardEvent } from 'react'
import { IconoDeAccion } from '../marca/IconoDeAccion'

interface CampoContrasenaProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type'> {
  id: string
  etiqueta: string
  error?: string
}

/**
 * Campo de contraseña con botón para mostrarla u ocultarla dentro del campo y aviso discreto de Bloq Mayús (C-29,
 * design D6). El botón tiene nombre accesible y `aria-pressed`; el aviso es un `role="status"` asociado al campo.
 * Compatible con `register` de React Hook Form (reenvía la ref y los eventos).
 */
export const CampoContrasena = forwardRef<HTMLInputElement, CampoContrasenaProps>(function CampoContrasena(
  { id, etiqueta, error, className = '', onKeyUp, onBlur, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false)
  const [mayusculas, setMayusculas] = useState(false)
  const idAviso = useId()
  const describe = [error !== undefined ? `${id}-error` : null, mayusculas ? idAviso : null].filter(Boolean).join(' ')

  function revisarMayusculas(evento: KeyboardEvent<HTMLInputElement>) {
    setMayusculas(evento.getModifierState('CapsLock'))
    onKeyUp?.(evento)
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-900">
        {etiqueta}
      </label>
      <div className="relative">
        <input
          {...props}
          ref={ref}
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={error !== undefined ? 'true' : 'false'}
          aria-describedby={describe === '' ? undefined : describe}
          onKeyUp={revisarMayusculas}
          onKeyDown={(evento) => setMayusculas(evento.getModifierState('CapsLock'))}
          onBlur={(evento) => {
            setMayusculas(false)
            onBlur?.(evento)
          }}
          className={`w-full rounded-lg border border-slate-500 bg-tarjeta py-2.5 pr-12 pl-3 text-base text-texto shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-foco aria-[invalid=true]:border-red-700 ${className}`}
        />
        <button
          type="button"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          aria-controls={id}
          onClick={() => setVisible((actual) => !actual)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-texto-suave hover:text-texto focus:outline-none focus-visible:ring-2 focus-visible:ring-foco"
        >
          <IconoDeAccion tipo={visible ? 'ojoTachado' : 'ojo'} className="h-5 w-5" />
        </button>
      </div>
      {mayusculas && (
        <p id={idAviso} role="status" className="text-xs font-medium text-amber-800 dark:text-amber-200">
          Bloq Mayús está activado
        </p>
      )}
      {error !== undefined && (
        <p id={`${id}-error`} className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  )
})
