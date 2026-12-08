import { useState } from 'react'
import { PanelLayout } from '../auth/PanelLayout'
import { useSesion } from '../auth/contextoSesion'
import {
  useActivar,
  useDesactivar,
  useProfesionalesDisponibles,
  useReenviarVerificacion,
  useRoles,
  useUsuarios,
  type UsuarioGestionado,
} from './api'
import { leerErrorDeApi } from '../../lib/erroresApi'
import { AvisoDeExito, MensajeDeErrorBanner } from '../../components/badge/BannerDeAviso'
import { EstadoBadge } from '../../components/badge/EstadoBadge'
import { TONO_DE_ROL } from '../../components/badge/tonos'
import { Celda } from '../../components/tabla/Celda'
import { CLASES_ACCION, CLASES_ACCION_DESACTIVAR, CLASES_ACCION_REACTIVAR, CLASES_BOTON_PRIMARIO, CLASES_BOTON_SECUNDARIO, CLASES_CELDA_DE_ENCABEZADO, CLASES_CONTENEDOR_DE_TABLA, CLASES_ENCABEZADO_DE_TABLA, CLASES_ENCABEZADO_FIJO, CLASES_FILA_DE_TABLA } from '../../components/formulario/estilos'
import { Dialogo } from '../../components/formulario/Dialogo'
import { FormularioBlanqueo } from './FormularioBlanqueo'
import { FormularioCambioEmail } from './FormularioCambioEmail'
import { FormularioCambioRol } from './FormularioCambioRol'
import { FormularioUsuario } from './FormularioUsuario'
import { SolicitudesDeAcceso } from './SolicitudesDeAcceso'

type DialogoAbierto =
  | { tipo: 'alta' }
  | { tipo: 'rol'; usuario: UsuarioGestionado }
  | { tipo: 'desactivar'; usuario: UsuarioGestionado }
  | { tipo: 'blanqueo'; usuario: UsuarioGestionado }
  | { tipo: 'email'; usuario: UsuarioGestionado }

/**
 * ABM simple de usuarios para el administrador (US-003, design D13). Una sola tabla semántica que en el
 * celular se apila como tarjetas por CSS, así lectores de pantalla y tests ven una sola estructura. C-29: arriba, las
 * solicitudes de acceso pendientes (si hay).
 */
export function UsuariosPage() {
  const { usuario: actual } = useSesion()
  const usuarios = useUsuarios()
  const roles = useRoles()
  const profesionales = useProfesionalesDisponibles()
  const activar = useActivar()
  const desactivar = useDesactivar()
  const reenviarVerificacion = useReenviarVerificacion()
  const [dialogo, setDialogo] = useState<DialogoAbierto | null>(null)
  const [aviso, setAviso] = useState('')
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const nombreDeRol = (codigo: string) => roles.data?.find((rol) => rol.codigo === codigo)?.nombre ?? codigo
  const cerrar = () => setDialogo(null)
  const terminar = (mensaje: string) => {
    setDialogo(null)
    setAviso(mensaje)
  }

  const reactivar = async (usuario: UsuarioGestionado) => {
    setErrorAccion(null)
    try {
      await activar.mutateAsync(usuario.id)
      setAviso('Usuario reactivado')
    } catch (error) {
      setErrorAccion(leerErrorDeApi(error).general)
    }
  }

  const reenviar = async (usuario: UsuarioGestionado) => {
    setErrorAccion(null)
    try {
      await reenviarVerificacion.mutateAsync(usuario.id)
      setAviso(`Enviamos un nuevo correo de verificación a ${usuario.email}`)
    } catch (error) {
      setErrorAccion(leerErrorDeApi(error).general)
    }
  }

  const confirmarDesactivacion = async (usuario: UsuarioGestionado) => {
    setErrorAccion(null)
    try {
      await desactivar.mutateAsync(usuario.id)
      terminar('Usuario desactivado')
    } catch (error) {
      setDialogo(null)
      setErrorAccion(leerErrorDeApi(error).general)
    }
  }

  return (
    <PanelLayout>
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4 sm:p-6">
        <div className={`${CLASES_ENCABEZADO_FIJO} flex flex-wrap items-center justify-between gap-3`}>
          <h1 className="text-2xl font-bold tracking-tight text-texto sm:text-3xl">Usuarios</h1>
          <button type="button" onClick={() => setDialogo({ tipo: 'alta' })} className={CLASES_BOTON_PRIMARIO}>
            Nuevo usuario
          </button>
        </div>

        <AvisoDeExito mensaje={aviso} />
        {errorAccion !== null && <MensajeDeErrorBanner>{errorAccion}</MensajeDeErrorBanner>}

        <SolicitudesDeAcceso alResolver={setAviso} />

        {usuarios.isPending && <p className="text-slate-700">Cargando usuarios…</p>}
        {usuarios.isError && (
          <MensajeDeErrorBanner>No pudimos cargar los usuarios. Probá de nuevo en unos minutos.</MensajeDeErrorBanner>
        )}

        {usuarios.data !== undefined && (
          <div className={CLASES_CONTENEDOR_DE_TABLA}>
          <table role="table" aria-label="Usuarios del consultorio" className="w-full text-left text-sm md:table">
            <thead className={CLASES_ENCABEZADO_DE_TABLA}>
              <tr role="row">
                <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Email</th>
                <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Rol</th>
                <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Profesional</th>
                <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Estado</th>
                <th role="columnheader" scope="col" className={CLASES_CELDA_DE_ENCABEZADO}>Acciones</th>
              </tr>
            </thead>
            <tbody className="flex flex-col gap-3 md:table-row-group">
              {usuarios.data.map((usuario) => {
                const esPropio = usuario.id === actual?.id
                return (
                  <tr
                    role="row"
                    key={usuario.id}
                    className={CLASES_FILA_DE_TABLA}
                  >
                    <Celda etiqueta="Email">
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="break-all text-slate-900">{usuario.email}</span>
                        {esPropio && (
                          <span className="rounded-full border border-borde bg-tarjeta-suave px-2 py-0.5 text-xs font-medium text-texto-suave">
                            (vos)
                          </span>
                        )}
                      </span>
                    </Celda>
                    <Celda etiqueta="Rol">
                      <EstadoBadge tono={TONO_DE_ROL[usuario.rol] ?? 'gris'}>{nombreDeRol(usuario.rol)}</EstadoBadge>
                    </Celda>
                    <Celda etiqueta="Profesional">{usuario.profesionalNombre ?? '—'}</Celda>
                    <Celda etiqueta="Estado">
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <EstadoBadge tono={usuario.activo ? 'esmeralda' : 'gris'} punto>
                          {usuario.activo ? 'Activo' : 'Inactivo'}
                        </EstadoBadge>
                        {/* C-32: estado de verificación del email, en texto y no solo con color. */}
                        <EstadoBadge tono={usuario.emailVerificado ? 'esmeralda' : 'ambar'}>
                          {usuario.emailVerificado ? 'Verificado' : 'Pendiente de verificación'}
                        </EstadoBadge>
                      </span>
                    </Celda>
                    <Celda etiqueta="Acciones">
                      {!esPropio && (
                        <span className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-label={`Cambiar rol de ${usuario.email}`}
                            onClick={() => setDialogo({ tipo: 'rol', usuario })}
                            className={CLASES_ACCION}
                          >
                            Cambiar rol
                          </button>
                          {usuario.activo ? (
                            <button
                              type="button"
                              aria-label={`Desactivar a ${usuario.email}`}
                              onClick={() => setDialogo({ tipo: 'desactivar', usuario })}
                              className={CLASES_ACCION_DESACTIVAR}
                            >
                              Desactivar
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Reactivar a ${usuario.email}`}
                              onClick={() => void reactivar(usuario)}
                              className={CLASES_ACCION_REACTIVAR}
                            >
                              Reactivar
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Cambiar email de ${usuario.email}`}
                            onClick={() => setDialogo({ tipo: 'email', usuario })}
                            className={CLASES_ACCION}
                          >
                            Cambiar email
                          </button>
                          {!usuario.emailVerificado && (
                            <button
                              type="button"
                              aria-label={`Reenviar verificación a ${usuario.email}`}
                              disabled={reenviarVerificacion.isPending}
                              onClick={() => void reenviar(usuario)}
                              className={CLASES_ACCION}
                            >
                              Reenviar verificación
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Blanquear contraseña de ${usuario.email}`}
                            onClick={() => setDialogo({ tipo: 'blanqueo', usuario })}
                            className={CLASES_ACCION}
                          >
                            Blanquear contraseña
                          </button>
                        </span>
                      )}
                    </Celda>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        )}
      </main>

      {dialogo?.tipo === 'alta' && (
        <Dialogo titulo="Nuevo usuario" alCerrar={cerrar}>
          <FormularioUsuario
            roles={roles.data ?? []}
            profesionales={profesionales.data ?? []}
            alTerminar={terminar}
            alCancelar={cerrar}
          />
        </Dialogo>
      )}
      {dialogo?.tipo === 'rol' && (
        <Dialogo titulo={`Cambiar rol de ${dialogo.usuario.email}`} alCerrar={cerrar}>
          <FormularioCambioRol
            usuario={dialogo.usuario}
            roles={roles.data ?? []}
            profesionales={profesionales.data ?? []}
            alTerminar={terminar}
            alCancelar={cerrar}
          />
        </Dialogo>
      )}
      {dialogo?.tipo === 'email' && (
        <Dialogo titulo={`Cambiar email de ${dialogo.usuario.email}`} alCerrar={cerrar}>
          <FormularioCambioEmail usuario={dialogo.usuario} alTerminar={terminar} alCancelar={cerrar} />
        </Dialogo>
      )}
      {dialogo?.tipo === 'blanqueo' && (
        <Dialogo titulo={`Blanquear contraseña de ${dialogo.usuario.email}`} alCerrar={cerrar}>
          <FormularioBlanqueo usuario={dialogo.usuario} alTerminar={terminar} alCancelar={cerrar} />
        </Dialogo>
      )}
      {dialogo?.tipo === 'desactivar' && (
        <Dialogo titulo={`¿Desactivar a ${dialogo.usuario.email}?`} alCerrar={cerrar}>
          <p className="text-slate-700">No va a poder ingresar hasta que lo reactives. Sus datos se conservan.</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={cerrar} className={CLASES_BOTON_SECUNDARIO}>
              Cancelar
            </button>
            <button
              type="button"
              disabled={desactivar.isPending}
              onClick={() => void confirmarDesactivacion(dialogo.usuario)}
              className={CLASES_BOTON_PRIMARIO}
            >
              Desactivar
            </button>
          </div>
        </Dialogo>
      )}
    </PanelLayout>
  )
}
