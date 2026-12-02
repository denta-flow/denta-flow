import { Link, useSearchParams } from 'react-router-dom'
import { CLASES_ACCION_PILL } from '../../components/formulario/estilos'
import { BotonVolverArriba } from '../../components/marca/BotonVolverArriba'
import { CabeceraPublica, PillVolverAlInicio } from '../../components/marca/CabeceraPublica'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import { useSesion } from '../auth/contextoSesion'
import { GUIAS, ROLES_DE_GUIA, esRolDeGuia, type RolDeGuia } from './guias'
import { SimuladorDeRol } from './SimuladorDeRol'

/** Íconos de trazo de cada tarjeta de rol (decorativos: el nombre del rol es el texto del botón). */
const ICONOS: Record<RolDeGuia, string> = {
  paciente: 'M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1m8-9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm9 9-3-3m0 0 3-3m-3 3h4',
  recepcion: 'M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm4 9 2 2 4-4',
  profesional: 'M12 3c-2.5 0-4 1.6-4 4 0 3 1 5.5 1.5 9 .3 2 1.2 3 1.8 3s.7-2 .7-3.5V15h0v.5c0 1.5.1 3.5.7 3.5s1.5-1 1.8-3c.5-3.5 1.5-6 1.5-9 0-2.4-1.5-4-4-4Z',
  administrador: 'M12 3 4 6v5c0 5 3.4 8.8 8 10 4.6-1.2 8-5 8-10V6l-8-3Zm-3 9 2 2 4-4',
}

const FOCO = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'

/** Lleva el recorrido a la vista después de elegir un rol (en el celular queda debajo de las tarjetas). */
function mostrarRecorrido() {
  requestAnimationFrame(() => {
    const suave = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    document.getElementById('recorrido')?.scrollIntoView?.({ behavior: suave ? 'smooth' : 'auto', block: 'start' })
  })
}

/**
 * Manual de uso público (C-24) convertido en guía interactiva por rol (C-26, design D6; spec manual-publico). Se monta
 * en `/manual` fuera de RutaProtegida y no llama a la API. El rol y el paso viven en la URL (`?rol=…&paso=…`), así se
 * pueden compartir y el botón atrás funciona.
 */
export function ManualPage() {
  const { usuario } = useSesion()
  const [parametros, setParametros] = useSearchParams()
  const rolPedido = parametros.get('rol')
  const rol = esRolDeGuia(rolPedido) ? rolPedido : null
  const guia = rol === null ? null : GUIAS[rol]
  const pasoPedido = Number(parametros.get('paso'))
  const paso =
    guia !== null && Number.isInteger(pasoPedido) && pasoPedido >= 1 && pasoPedido <= guia.pasos.length ? pasoPedido : 1

  function ir(nuevoRol: RolDeGuia, nuevoPaso: number) {
    setParametros({ rol: nuevoRol, paso: String(nuevoPaso) })
  }

  /** "Elegir otro rol" desde el cierre: se quita el recorrido y el foco vuelve a las tarjetas de rol. */
  function elegirOtroRol() {
    // Las tarjetas de rol están siempre en pantalla, así el foco se mueve en el acto (sin esperar un cuadro).
    const primera = document.querySelector<HTMLButtonElement>('[aria-label="Elegí tu rol"] button')
    primera?.focus({ preventScroll: true })
    primera?.scrollIntoView?.({ block: 'center' })
    setParametros({})
  }

  return (
    <div className="min-h-screen bg-superficie text-texto">
      <CabeceraPublica
        ancho="max-w-6xl"
        acciones={
          usuario === null ? undefined : (
            <>
              <Link to="/panel" className={CLASES_ACCION_PILL}>
                <IconoDeAccion tipo="volver" />
                Volver al panel
              </Link>
              <PillVolverAlInicio />
            </>
          )
        }
      />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-8 pb-28 sm:px-6">
        <div className="flex flex-col gap-3">
          <p className="self-start rounded-full border border-marca-200 bg-marca-50/70 px-3 py-1 text-xs font-semibold tracking-wide text-acento-fuerte uppercase dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa">
            Guía interactiva
          </p>
          <h1 className="text-3xl font-bold tracking-tight break-words text-texto sm:text-4xl">DentaFlow — Manual de Uso</h1>
          <p className="max-w-3xl text-base text-texto-suave">
            Elegí tu rol y recorré, paso a paso, las pantallas reales de DentaFlow: los puntos numerados marcan dónde
            mirar y a la derecha está qué hacer. Podés cambiar de rol cuando quieras. Todos los nombres, documentos,
            teléfonos y emails de los ejemplos son ficticios.
          </p>
        </div>

        <section aria-labelledby="titulo-roles" className="flex flex-col gap-3">
          <h2 id="titulo-roles" className="text-xl font-bold text-texto">
            ¿Quién sos?
          </h2>
          <div role="group" aria-label="Elegí tu rol" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES_DE_GUIA.map((opcion) => {
              const elegido = opcion === rol
              return (
                <button
                  key={opcion}
                  type="button"
                  aria-pressed={elegido}
                  onClick={() => {
                    ir(opcion, 1)
                    mostrarRecorrido()
                  }}
                  className={`group flex flex-col gap-3 rounded-2xl border p-4 text-left shadow-sm transition ${FOCO} ${
                    elegido
                      ? 'border-acento bg-marca-50 ring-2 ring-acento/40 dark:border-turquesa dark:bg-turquesa/10'
                      : 'border-borde bg-tarjeta hover:-translate-y-0.5 hover:border-acento hover:shadow-md motion-reduce:transform-none'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${
                      elegido ? 'bg-marca-700 text-white' : 'bg-teal-500/15 text-teal-700 dark:text-turquesa'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d={ICONOS[opcion]} />
                    </svg>
                  </span>
                  <span data-nombre-rol className="text-lg font-bold text-texto">
                    {GUIAS[opcion].nombre}
                  </span>
                  <span className="text-sm text-texto-suave">{GUIAS[opcion].descripcion}</span>
                  <span className="text-xs font-semibold text-acento-fuerte dark:text-turquesa">
                    {GUIAS[opcion].pasos.length} pasos {elegido ? '· en curso' : '· empezar'}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {rol !== null && guia !== null && (
          <SimuladorDeRol
            key={rol}
            guia={guia}
            paso={paso}
            alCambiarPaso={(nuevo) => ir(rol, nuevo)}
            alElegirOtroRol={elegirOtroRol}
          />
        )}
      </main>
      <BotonVolverArriba />
    </div>
  )
}
