import { CAPTURAS } from './capturas'
import { Boton, FuncionDelManual, Nota, SeccionDelManual } from './piezas'

/** Sección #paciente: reserva sin registro, confirmación, cancelación/reprogramación, lista de espera y privacidad. */
export function ManualPaciente() {
  return (
    <SeccionDelManual
      id="paciente"
      titulo="Paciente"
      resumen="Todo se hace desde el celular o la computadora, sin crear una cuenta ni recordar contraseñas."
    >
      <FuncionDelManual
        titulo="Reservar un turno online"
        capturas={[CAPTURAS.reservaPrestacion, CAPTURAS.reservaDatos]}
        pasos={[
          <>
            En la portada tocá <Boton>Reservar un turno</Boton>.
          </>,
          <>
            Elegí la prestación (por ejemplo, <em>Limpieza dental</em>). Cada una muestra cuánto dura.
          </>,
          <>
            Elegí el profesional o dejá <Boton>Cualquier profesional</Boton> para ver más horarios.
          </>,
          <>Elegí el día y el horario. Solo aparecen los horarios que están libres de verdad.</>,
          <>
            Completá tus datos: nombre, apellido, DNI, teléfono y email (por ejemplo, Juan Pérez, DNI 20.000.001,{' '}
            <span className="whitespace-nowrap">011 15 5555-0001</span>, juan.perez@example.com).
          </>,
          <>
            Leé el aviso de privacidad y marcá <Boton>Leí y acepto el aviso de privacidad</Boton>. Después tocá{' '}
            <Boton>Reservar turno</Boton>.
          </>,
          <>Te llega un email con los datos del turno y los enlaces para confirmarlo, cancelarlo o reprogramarlo.</>,
        ]}
      >
        <p className="text-base text-slate-800">
          Reservás sin crear una cuenta: alcanza con tus datos de contacto. El turno queda <em>pendiente</em> hasta que lo
          confirmes. Si algún dato tiene un error, el formulario lo marca con un texto que explica cómo corregirlo.
        </p>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Confirmar tu turno desde el recordatorio"
        capturas={[CAPTURAS.turnoConfirmar]}
        pasos={[
          <>Unas 24 horas antes del turno te llega un email de recordatorio.</>,
          <>Abrí el enlace de confirmación del email: se abre la pantalla “Confirmá tu turno” con el resumen.</>,
          <>
            Tocá <Boton>Confirmar mi turno</Boton>. Listo: con un solo toque el consultorio ya sabe que vas.
          </>,
        ]}
      >
        <Nota>
          si no confirmás dentro de las 6 horas siguientes al recordatorio, te reenviamos el aviso una sola vez y
          recepción ve el turno marcado como “sin confirmar”: puede escribirte por WhatsApp o llamarte.
        </Nota>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Cancelar o reprogramar tu turno"
        capturas={[CAPTURAS.turnoReprogramar]}
        pasos={[
          <>Abrí el enlace de cancelar o de reprogramar que está en el email del turno.</>,
          <>
            Para cancelar, revisá el resumen y tocá <Boton>Confirmar cancelación</Boton>. Si preferís otro día, tocá{' '}
            <Boton>Prefiero reprogramarlo</Boton>.
          </>,
          <>
            Para reprogramar, elegí un nuevo día y horario y tocá <Boton>Confirmar nuevo horario</Boton>. Te llega un
            email con el turno actualizado.
          </>,
        ]}
      >
        <Nota>
          podés hacerlo online mientras falte más que la anticipación mínima que fija el consultorio (por defecto, 24
          horas). Pasado ese plazo, la pantalla te lo avisa y tenés que comunicarte con el consultorio.
        </Nota>
      </FuncionDelManual>

      <FuncionDelManual
        titulo="Lista de espera"
        pasos={[
          <>Si no encontrás horario, pedile a recepción que te anote en la lista de espera.</>,
          <>Si alguien cancela un turno que te sirve, te llega un email con la oferta.</>,
          <>
            Abrí el enlace y tocá <Boton>Aceptar turno</Boton>. El turno es del primero que acepta: si otro paciente
            llegó antes, la pantalla te lo avisa.
          </>,
        ]}
      />

      <FuncionDelManual titulo="Tus datos personales (Ley 25.326)">
        <p className="text-base text-slate-800">
          Antes de reservar se muestra el aviso de privacidad del consultorio. Tus datos se usan solo para gestionar tus
          turnos y avisarte sobre ellos. Tenés derecho de acceso, rectificación y supresión de tus datos: pedilo al
          consultorio por sus medios de contacto.
        </p>
      </FuncionDelManual>
    </SeccionDelManual>
  )
}
