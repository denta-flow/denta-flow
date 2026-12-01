import { CAPTURAS } from './capturas'
import { Boton, FuncionDelManual, Nota, SeccionDelManual } from './piezas'

/** Sección #administrador: recursos, horarios y bloqueos, usuarios, auditoría y parámetros. */
export function ManualAdministrador() {
  return (
    <SeccionDelManual
      id="administrador"
      titulo="Administrador"
      resumen="El administrador puede hacer todo lo de recepción y, además, configura el consultorio y el personal."
    >
      <FuncionDelManual
        titulo="Administrar profesionales, sillones y prestaciones"
        capturas={[CAPTURAS.recursos]}
        pasos={[
          <>
            Abrí <Boton>Recursos</Boton> y elegí la pestaña <Boton>Profesionales</Boton>, <Boton>Sillones</Boton> o{' '}
            <Boton>Prestaciones</Boton>.
          </>,
          <>
            Usá <Boton>Nuevo profesional</Boton>, <Boton>Nuevo sillón</Boton> o <Boton>Nueva prestación</Boton> para
            crear, o <Boton>Editar</Boton> para cambiar uno existente.
          </>,
          <>
            En cada prestación indicá la <Boton>Duración (minutos)</Boton>: con ella se calculan los horarios libres.
          </>,
          <>
            A cada profesional asignale las prestaciones que realiza. Para dejar de usar un recurso, desactivalo; podés
            reactivarlo cuando quieras.
          </>,
        ]}
      />

      <FuncionDelManual titulo="Horarios de atención y bloqueos">
        <p className="text-base text-slate-800">
          Cada profesional tiene sus horarios habituales por día de la semana, sin rangos superpuestos. Un bloqueo cierra
          un rango de fechas y horas para un profesional, un sillón o todo el consultorio (por ejemplo, una capacitación
          o un feriado). Un bloqueo no cancela los turnos ya tomados: avisa cuáles quedan afectados e impide reservas
          nuevas en ese rango.
        </p>
        <Nota>
          esta versión todavía no tiene una pantalla para horarios y bloqueos: se cargan a través de la API del sistema
          con un usuario administrador. La reserva online y la carga de turnos ya los respetan.
        </Nota>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Usuarios y roles"
        capturas={[CAPTURAS.usuarios]}
        pasos={[
          <>
            Abrí <Boton>Usuarios</Boton> y tocá <Boton>Nuevo usuario</Boton>.
          </>,
          <>
            Cargá el email (por ejemplo, martin.silva@example.com), una contraseña inicial y el rol: Administrador,
            Recepción o Profesional. Un profesional queda vinculado a su ficha de Recursos.
          </>,
          <>
            Desde la tabla podés <Boton>Cambiar rol</Boton>, <Boton>Desactivar</Boton> o reactivar un usuario y{' '}
            <Boton>Blanquear contraseña</Boton> si alguien la olvidó.
          </>,
        ]}
      >
        <p className="text-base text-slate-800">
          Cada rol ve solo lo que le corresponde, y el sistema lo vuelve a verificar en cada operación.
        </p>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Auditoría e historial de cada turno"
        capturas={[CAPTURAS.historial]}
        pasos={[
          <>Buscá el turno en la agenda.</>,
          <>
            Tocá <Boton>Ver historial</Boton>: aparecen todos sus cambios en orden (creación, confirmación, cancelación,
            reprogramación, asistencia), con quién lo hizo y cuándo.
          </>,
        ]}
      >
        <p className="text-base text-slate-800">
          El historial es inmutable: no se puede modificar ni borrar, ni siquiera desde una cuenta de administrador.
        </p>
      </FuncionDelManual>

      <FuncionDelManual titulo="Parámetros del consultorio">
        <p className="text-base text-slate-800">El administrador define cómo se comporta el sistema:</p>
        <ul className="list-disc space-y-1.5 pl-6 text-base text-slate-800">
          <li>
            La anticipación mínima para cancelar o reprogramar online (por defecto, 24 horas).
          </li>
          <li>El texto del aviso de privacidad que acepta el paciente al reservar.</li>
          <li>
            Cuántas horas antes sale el recordatorio por email (24 por defecto) y cuántas horas después se reenvía si el
            turno sigue sin confirmar (6 por defecto).
          </li>
          <li>La plantilla del mensaje de WhatsApp que usa recepción.</li>
        </ul>
        <Nota>
          como los horarios y bloqueos, estos parámetros se cambian a través de la API del sistema; todavía no tienen
          pantalla propia.
        </Nota>
      </FuncionDelManual>
    </SeccionDelManual>
  )
}
