import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

interface DialogoProps {
  titulo: string
  alCerrar: () => void
  children: ReactNode
  /** C-25: panel translúcido con desenfoque (efecto cristal) y más ancho, para el buscador de pacientes. */
  cristal?: boolean
  /** C-27: panel lateral derecho a todo el alto (ficha del paciente); en el celular ocupa todo el ancho. */
  lateral?: boolean
}

/**
 * Diálogo modal accesible con el `<dialog>` nativo (design D13): nombre accesible por su título, `Esc`
 * para cerrar y foco devuelto al elemento que lo abrió. Si el navegador no implementa `showModal` (p. ej.
 * jsdom), lo muestra como diálogo abierto no modal. Se monta solo mientras está abierto.
 */
export function Dialogo({ titulo, alCerrar, children, cristal = false, lateral = false }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()
  // Quién abrió el diálogo, leído una sola vez al montar. En StrictMode el efecto se repite con el modal ya
  // abierto y document.activeElement ya es un control del diálogo: leerlo ahí perdía el foco al cerrar (C-21).
  const [anterior] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))

  useEffect(() => {
    const dialogo = ref.current
    if (dialogo !== null && !dialogo.open) {
      if (typeof dialogo.showModal === 'function') {
        dialogo.showModal()
      } else {
        dialogo.setAttribute('open', '')
      }
    }
    dialogo?.querySelector<HTMLElement>('input:not([tabindex="-1"]), select:not([tabindex="-1"]), button:not([tabindex="-1"])')?.focus()
    return () => {
      anterior?.focus()
    }
  }, [anterior])

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault()
        alCerrar()
      }}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') {
          alCerrar()
        }
      }}
      className={`border border-borde p-0 text-texto shadow-2xl backdrop:bg-medianoche/60 backdrop:backdrop-blur-sm ${
        lateral
          ? 'my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-xl overflow-y-auto rounded-none bg-tarjeta sm:rounded-l-2xl'
          : cristal
            ? 'm-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-tarjeta/85 backdrop-blur-xl'
            : 'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-tarjeta'
      }`}
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id={idTitulo} className="text-lg font-bold tracking-tight text-texto">
          {titulo}
        </h2>
        {children}
      </div>
    </dialog>
  )
}
