import { useEffect, useRef, useState } from 'react'

/** Desplazamiento (en px) a partir del cual aparece el botón. */
export const UMBRAL_VOLVER_ARRIBA = 300

type Desplazable = Document | HTMLElement

function desplazamientoDe(origen: Desplazable): number {
  return origen instanceof HTMLElement ? origen.scrollTop : window.scrollY
}

interface BotonVolverArribaProps {
  /** Hay otro botón flotante debajo del asistente (WhatsApp de la portada): el botón sube un lugar más. */
  sobreOtroFlotante?: boolean
}

/**
 * Botón flotante "Volver arriba" (C-25, D11). Escucha el scroll de la página y el del contenedor del panel (que en
 * escritorio scrollea solo, sin mover la ventana) y aparece pasados 300 px. Al usarlo, sube y deja el foco en el
 * título de la pantalla, así quien usa teclado no queda perdido cuando el botón desaparece. Va encima del asistente
 * flotante (C-26), que ocupa la esquina.
 */
export function BotonVolverArriba({ sobreOtroFlotante = false }: BotonVolverArribaProps) {
  const [visible, setVisible] = useState(false)
  const origen = useRef<Desplazable>(document)

  useEffect(() => {
    function alDesplazar(evento: Event) {
      const destino = evento.target instanceof HTMLElement ? evento.target : document
      origen.current = destino
      setVisible(desplazamientoDe(destino) > UMBRAL_VOLVER_ARRIBA)
    }
    document.addEventListener('scroll', alDesplazar, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', alDesplazar, { capture: true })
  }, [])

  if (!visible) {
    return null
  }

  function volverArriba() {
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    const opciones: ScrollToOptions = { top: 0, behavior: sinMovimiento ? 'auto' : 'smooth' }
    const actual = origen.current
    if (actual instanceof HTMLElement) {
      actual.scrollTo(opciones)
    } else {
      window.scrollTo(opciones)
    }
    const titulo = document.querySelector<HTMLElement>('main h1')
    if (titulo !== null) {
      if (!titulo.hasAttribute('tabindex')) {
        titulo.setAttribute('tabindex', '-1')
      }
      titulo.focus({ preventScroll: true })
    }
    setVisible(false)
  }

  return (
    <button
      type="button"
      aria-label="Volver arriba"
      title="Volver arriba"
      onClick={volverArriba}
      data-no-imprimir
      className={`fixed right-4 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-borde bg-tarjeta/90 text-acento shadow-lg backdrop-blur-md transition hover:-translate-y-0.5 hover:border-acento focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 motion-reduce:transform-none ${
        sobreOtroFlotante ? 'bottom-36' : 'bottom-20'
      }`}
    >
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 19V5m-6 6 6-6 6 6" />
      </svg>
    </button>
  )
}
