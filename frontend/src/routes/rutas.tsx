import { Navigate, type RouteObject } from 'react-router-dom'
import { AgendaPage } from '../features/agenda/AgendaPage'
import { CargaDeTurnoPage } from '../features/agenda/CargaDeTurnoPage'
import { AusentismoPage } from '../features/ausentismo/AusentismoPage'
import { IngresarPage } from '../features/auth/IngresarPage'
import { PanelPage } from '../features/auth/PanelPage'
import { RecuperarContrasenaPage } from '../features/auth/RecuperarContrasenaPage'
import { RestablecerContrasenaPage } from '../features/auth/RestablecerContrasenaPage'
import { VerificarEmailPage } from '../features/auth/VerificarEmailPage'
import { SolicitarAccesoPage } from '../features/auth/SolicitarAccesoPage'
import { RutaProtegida } from '../features/auth/RutaProtegida'
import { PrestacionesTab } from '../features/recursos/PrestacionesTab'
import { ProfesionalesTab } from '../features/recursos/ProfesionalesTab'
import { RecursosPage } from '../features/recursos/RecursosPage'
import { ReservaPage } from '../features/reserva/ReservaPage'
import { SillonesTab } from '../features/recursos/SillonesTab'
import { CancelarTurnoPage } from '../features/turno-paciente/CancelarTurnoPage'
import { ConfirmarTurnoPage } from '../features/turno-paciente/ConfirmarTurnoPage'
import { ReprogramarTurnoPage } from '../features/turno-paciente/ReprogramarTurnoPage'
import { AceptarOfertaPage } from '../features/lista-espera/AceptarOfertaPage'
import { ListaEsperaPage } from '../features/lista-espera/ListaEsperaPage'
import { PacientesPage } from '../features/pacientes/PacientesPage'
import { ManualPage } from '../features/manual/ManualPage'
import { UsuariosPage } from '../features/usuarios/UsuariosPage'
import { ConfiguracionPage } from '../features/configuracion/ConfiguracionPage'
import { HorariosPage } from '../features/configuracion/HorariosPage'
import { DisposicionRaiz } from './DisposicionRaiz'
import { InicioPage } from './InicioPage'

/** Pantallas de la SPA. Cada feature agrega las suyas acá; las del panel van dentro de RutaProtegida. */
const pantallas: RouteObject[] = [
  {
    path: '/',
    element: <InicioPage />,
  },
  {
    // C-16: reserva online pública, sin sesión (RN-DI-03).
    path: '/reservar',
    element: <ReservaPage />,
  },
  // C-17: gestión del turno con el token del email, pública y sin sesión.
  { path: '/turno/:token/confirmar', element: <ConfirmarTurnoPage /> },
  { path: '/turno/:token/cancelar', element: <CancelarTurnoPage /> },
  { path: '/turno/:token/reprogramar', element: <ReprogramarTurnoPage /> },
  { path: '/lista-espera/aceptar', element: <AceptarOfertaPage /> },
  // C-24: manual de uso público, sin sesión ni token (US-034).
  { path: '/manual', element: <ManualPage /> },
  {
    path: '/ingresar',
    element: <IngresarPage />,
  },
  // C-29: recuperación de contraseña y solicitud de acceso del personal, públicas y sin sesión.
  { path: '/recuperar-contrasena', element: <RecuperarContrasenaPage /> },
  { path: '/restablecer-contrasena', element: <RestablecerContrasenaPage /> },
  { path: '/solicitar-acceso', element: <SolicitarAccesoPage /> },
  // C-32: verificación del email del personal con el enlace del correo, pública y sin sesión.
  { path: '/verificar-email', element: <VerificarEmailPage /> },
  {
    path: '/panel',
    element: (
      <RutaProtegida>
        <PanelPage />
      </RutaProtegida>
    ),
  },
  {
    // C-11: los tres roles internos; el profesional solo ve sus turnos (lo verifica el backend).
    path: '/panel/agenda',
    element: (
      <RutaProtegida>
        <AgendaPage />
      </RutaProtegida>
    ),
  },
  {
    // C-12: la carga manual de turnos y sobreturnos es de recepción y del administrador (lo verifica el backend).
    path: '/panel/agenda/nuevo-turno',
    element: (
      <RutaProtegida roles={['administrador', 'recepcion']}>
        <CargaDeTurnoPage />
      </RutaProtegida>
    ),
  },
  {
    // C-23: indicadores de ausentismo; los tres roles internos (el profesional solo ve los suyos en el backend).
    path: '/panel/ausentismo',
    element: (
      <RutaProtegida>
        <AusentismoPage />
      </RutaProtegida>
    ),
  },
  {
    // C-05: lectura para los tres roles internos; las acciones de edición son solo del administrador.
    path: '/panel/recursos',
    element: (
      <RutaProtegida>
        <RecursosPage />
      </RutaProtegida>
    ),
    children: [
      { index: true, element: <Navigate to="profesionales" replace /> },
      { path: 'profesionales', element: <ProfesionalesTab /> },
      { path: 'sillones', element: <SillonesTab /> },
      { path: 'prestaciones', element: <PrestacionesTab /> },
    ],
  },
  {
    // C-27: pacientes del consultorio para los tres roles internos; el profesional solo ve los suyos (backend).
    path: '/panel/pacientes',
    element: (
      <RutaProtegida>
        <PacientesPage />
      </RutaProtegida>
    ),
  },
  {
    path: '/panel/lista-espera',
    element: (
      <RutaProtegida roles={['administrador', 'recepcion']}>
        <ListaEsperaPage />
      </RutaProtegida>
    ),
  },
  {
    // C-26: horarios semanales y bloqueos (API de C-06), solo del administrador (el backend también lo verifica).
    path: '/panel/horarios',
    element: (
      <RutaProtegida roles={['administrador']}>
        <HorariosPage />
      </RutaProtegida>
    ),
  },
  {
    // C-26: parámetros del consultorio (API de C-07), solo del administrador.
    path: '/panel/configuracion',
    element: (
      <RutaProtegida roles={['administrador']}>
        <ConfiguracionPage />
      </RutaProtegida>
    ),
  },
  {
    path: '/panel/usuarios',
    element: (
      <RutaProtegida roles={['administrador']}>
        <UsuariosPage />
      </RutaProtegida>
    ),
  },
]

/** Rutas de la SPA: todas dentro de la disposición raíz, que agrega el asistente flotante (C-26). */
export const rutas: RouteObject[] = [{ element: <DisposicionRaiz />, children: pantallas }]
