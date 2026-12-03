import { useState } from 'react'
import { MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import { EstadoBadge } from '../../components/badge/EstadoBadge'
import { TONO_DE_ROL } from '../../components/badge/tonos'
import { Campo } from '../../components/formulario/Campo'
import { Dialogo } from '../../components/formulario/Dialogo'
import {
  ariaDeError,
  CLASES_ACCION_DESACTIVAR,
  CLASES_ACCION_REACTIVAR,
  CLASES_BOTON_PRIMARIO,
  CLASES_BOTON_SECUNDARIO,
  CLASES_CONTROL,
  CLASES_TARJETA_MARCA,
} from '../../components/formulario/estilos'
import { leerErrorDeApi } from '../../lib/erroresApi'
import {
  useAprobarSolicitud,
  useProfesionalesDisponibles,
  useRechazarSolicitud,
  useSolicitudesDeAcceso,
  type SolicitudDeAcceso,
} from './api'

const NOMBRE_DE_ROL: Record<SolicitudDeAcceso['rolSolicitado'], string> = {
  recepcion: 'Recepción',
  profesional: 'Profesional',
}

type DialogoDeSolicitud =
  | { tipo: 'aprobar'; solicitud: SolicitudDeAcceso }
  | { tipo: 'rechazar'; solicitud: SolicitudDeAcceso }

interface SolicitudesDeAccesoProps {
  alResolver: (mensaje: string) => void
}

/**
 * Solicitudes de acceso pendientes en /panel/usuarios (C-29, spec solicitud-acceso-personal). Si no hay pendientes no
 * se muestra. Aprobar como recepción es directo; como profesional, pide el profesional a vincular. Rechazar se
 * confirma en un diálogo, igual que desactivar.
 */
export function SolicitudesDeAcceso({ alResolver }: SolicitudesDeAccesoProps) {
  const solicitudes = useSolicitudesDeAcceso()
  const aprobar = useAprobarSolicitud()
  const rechazar = useRechazarSolicitud()
  const [dialogo, setDialogo] = useState<DialogoDeSolicitud | null>(null)
  const [error, setError] = useState<string | null>(null)
  const pendientes = solicitudes.data ?? []

  const aprobarComoRecepcion = async (solicitud: SolicitudDeAcceso) => {
    setError(null)
    try {
      await aprobar.mutateAsync({ id: solicitud.id, rol: 'recepcion', profesionalId: null })
      alResolver(`Solicitud de ${solicitud.nombre} aprobada: ya puede ingresar`)
    } catch (falla) {
      setError(leerErrorDeApi(falla).general)
    }
  }

  const confirmarRechazo = async (solicitud: SolicitudDeAcceso) => {
    setError(null)
    try {
      await rechazar.mutateAsync(solicitud.id)
      setDialogo(null)
      alResolver(`Solicitud de ${solicitud.nombre} rechazada`)
    } catch (falla) {
      setDialogo(null)
      setError(leerErrorDeApi(falla).general)
    }
  }

  if (pendientes.length === 0 && error === null) {
    return null
  }

  return (
    <section aria-labelledby="titulo-solicitudes" className={`${CLASES_TARJETA_MARCA} flex flex-col gap-3 p-4 sm:p-5`}>
      <div className="flex flex-col gap-1">
        <h2 id="titulo-solicitudes" className="text-lg font-semibold text-texto">
          Solicitudes de acceso pendientes ({pendientes.length})
        </h2>
        <p className="text-sm text-texto-suave">
          Personas del equipo que pidieron una cuenta desde la pantalla de ingreso. Revisá que sean del consultorio
          antes de aprobar.
        </p>
      </div>
      {error !== null && <MensajeDeErrorBanner>{error}</MensajeDeErrorBanner>}
      <ul className="flex flex-col divide-y divide-borde">
        {pendientes.map((solicitud) => (
          <li key={solicitud.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col">
              <span className="font-semibold text-texto">{solicitud.nombre}</span>
              <span className="break-all text-sm text-texto-suave">{solicitud.email}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EstadoBadge tono={TONO_DE_ROL[solicitud.rolSolicitado] ?? 'gris'}>
                {NOMBRE_DE_ROL[solicitud.rolSolicitado]}
              </EstadoBadge>
              <button
                type="button"
                aria-label={`Aprobar la solicitud de ${solicitud.nombre}`}
                disabled={aprobar.isPending}
                onClick={() =>
                  solicitud.rolSolicitado === 'recepcion'
                    ? void aprobarComoRecepcion(solicitud)
                    : setDialogo({ tipo: 'aprobar', solicitud })
                }
                className={CLASES_ACCION_REACTIVAR}
              >
                Aprobar
              </button>
              <button
                type="button"
                aria-label={`Rechazar la solicitud de ${solicitud.nombre}`}
                onClick={() => setDialogo({ tipo: 'rechazar', solicitud })}
                className={CLASES_ACCION_DESACTIVAR}
              >
                Rechazar
              </button>
            </div>
          </li>
        ))}
      </ul>

      {dialogo?.tipo === 'aprobar' && (
        <Dialogo titulo={`Aprobar a ${dialogo.solicitud.nombre}`} alCerrar={() => setDialogo(null)}>
          <AprobacionComoProfesional
            solicitud={dialogo.solicitud}
            alTerminar={(mensaje) => {
              setDialogo(null)
              alResolver(mensaje)
            }}
            alCancelar={() => setDialogo(null)}
          />
        </Dialogo>
      )}
      {dialogo?.tipo === 'rechazar' && (
        <Dialogo titulo={`¿Rechazar la solicitud de ${dialogo.solicitud.nombre}?`} alCerrar={() => setDialogo(null)}>
          <p className="text-slate-700">No se crea ninguna cuenta. La persona puede volver a pedir acceso.</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setDialogo(null)} className={CLASES_BOTON_SECUNDARIO}>
              Cancelar
            </button>
            <button
              type="button"
              disabled={rechazar.isPending}
              onClick={() => void confirmarRechazo(dialogo.solicitud)}
              className={CLASES_BOTON_PRIMARIO}
            >
              Rechazar solicitud
            </button>
          </div>
        </Dialogo>
      )}
    </section>
  )
}

interface AprobacionComoProfesionalProps {
  solicitud: SolicitudDeAcceso
  alTerminar: (mensaje: string) => void
  alCancelar: () => void
}

/** El administrador vincula la cuenta nueva con un profesional activo sin usuario (regla del alta, C-04). */
function AprobacionComoProfesional({ solicitud, alTerminar, alCancelar }: AprobacionComoProfesionalProps) {
  const profesionales = useProfesionalesDisponibles()
  const aprobar = useAprobarSolicitud()
  const [profesionalId, setProfesionalId] = useState('')
  const [error, setError] = useState<string | undefined>(undefined)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)

  const enviar = async () => {
    setErrorGeneral(null)
    if (profesionalId === '') {
      setError('Elegí el profesional a vincular')
      return
    }
    setError(undefined)
    try {
      await aprobar.mutateAsync({ id: solicitud.id, rol: 'profesional', profesionalId: Number(profesionalId) })
      alTerminar(`Solicitud de ${solicitud.nombre} aprobada: ya puede ingresar`)
    } catch (falla) {
      setErrorGeneral(leerErrorDeApi(falla).general)
    }
  }

  return (
    <form
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault()
        void enviar()
      }}
      className="flex flex-col gap-3"
    >
      <p className="text-sm text-texto-suave">
        {solicitud.nombre} ({solicitud.email}) pidió acceso como profesional. Elegí a qué profesional de la agenda
        corresponde su cuenta.
      </p>
      <Campo id="aprobar-profesional" etiqueta="Profesional" error={error}>
        <select
          id="aprobar-profesional"
          value={profesionalId}
          onChange={(evento) => setProfesionalId(evento.target.value)}
          className={CLASES_CONTROL}
          {...ariaDeError('aprobar-profesional', error)}
        >
          <option value="">Elegí un profesional</option>
          {(profesionales.data ?? []).map((profesional) => (
            <option key={profesional.id} value={profesional.id}>
              {profesional.nombre} {profesional.apellido}
            </option>
          ))}
        </select>
      </Campo>
      {errorGeneral !== null && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800">
          {errorGeneral}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={alCancelar} className={CLASES_BOTON_SECUNDARIO}>
          Cancelar
        </button>
        <button type="submit" disabled={aprobar.isPending} className={CLASES_BOTON_PRIMARIO}>
          Aprobar y crear usuario
        </button>
      </div>
    </form>
  )
}
