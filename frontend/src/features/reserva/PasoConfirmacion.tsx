import { Link } from 'react-router-dom'
import { CLASES_ACCION_PILL, CLASES_BOTON_SECUNDARIO } from '../../components/formulario/estilos'
import { IconoDeAccion } from '../../components/marca/IconoDeAccion'
import { enlaceWhatsapp } from '../../lib/consultorio'
import { fechaYHoraDe } from './fechasDelConsultorio'
import type { ReservaConfirmada } from './reservaApi'
import { TituloDePaso } from './TituloDePaso'

/** Texto del comprobante: solo el turno, nunca DNI, teléfono ni email del paciente (Ley 25.326). */
function textoDelComprobante(reserva: ReservaConfirmada): string {
  return [
    'Mi turno en DentaFlow',
    `Fecha y hora: ${fechaYHoraDe(reserva.inicio)} (hora de Argentina)`,
    `Prestación: ${reserva.prestacion}`,
    `Profesional: ${reserva.profesional}`,
    'Lo confirmo desde el email que me enviaron.',
  ].join('\n')
}

/**
 * Último paso: el turno quedó reservado y pendiente (PA-10). No muestra a qué email se envió la confirmación: si el
 * DNI ya existía se usa el email registrado (C-16 design D7). C-25: comprobante para guardar en WhatsApp o imprimir.
 */
export function PasoConfirmacion({ reserva, alReservarOtro }: { reserva: ReservaConfirmada; alReservarOtro: () => void }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-800">
          <svg viewBox="0 0 20 20" className="h-6 w-6" fill="currentColor">
            <path d="M8 13.2 4.8 10l-1.1 1.1L8 15.4l8.3-8.3-1.1-1.1L8 13.2Z" />
          </svg>
        </span>
        <TituloDePaso>¡Listo! Reservaste tu turno</TituloDePaso>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 rounded-lg border border-borde bg-superficie-marca p-4 text-base">
        <dt className="font-semibold">Fecha y hora</dt>
        <dd>{fechaYHoraDe(reserva.inicio)} (hora de Argentina)</dd>
        <dt className="font-semibold">Prestación</dt>
        <dd>{reserva.prestacion}</dd>
        <dt className="font-semibold">Profesional</dt>
        <dd>{reserva.profesional}</dd>
      </dl>
      <p className="text-base text-slate-800">
        Tu turno queda pendiente hasta que lo confirmes desde el email que te enviamos con los enlaces para confirmar,
        cancelar o reprogramar. Si no lo ves, revisá la carpeta de correo no deseado.
      </p>
      <div data-no-imprimir className="flex flex-col gap-2 sm:flex-row">
        <a
          href={enlaceWhatsapp(null, textoDelComprobante(reserva))}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-whatsapp px-4 py-2 font-semibold text-white hover:bg-whatsapp-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2"
        >
          Guardar en WhatsApp
        </a>
        <button type="button" onClick={() => window.print()} className={`${CLASES_BOTON_SECUNDARIO} min-h-11`}>
          Imprimir comprobante
        </button>
      </div>
      <div data-no-imprimir className="flex flex-col gap-2 border-t border-borde pt-4 sm:flex-row">
        <Link to="/" className={`${CLASES_ACCION_PILL} justify-center`}>
          <IconoDeAccion tipo="volver" />
          Volver al inicio
        </Link>
        <button type="button" onClick={alReservarOtro} className={`${CLASES_ACCION_PILL} justify-center`}>
          Reservar otro turno
          <IconoDeAccion tipo="ir" />
        </button>
      </div>
    </section>
  )
}
