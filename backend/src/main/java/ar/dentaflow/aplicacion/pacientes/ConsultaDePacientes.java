package ar.dentaflow.aplicacion.pacientes;

import ar.dentaflow.dominio.comun.RecursoNoEncontradoException;
import ar.dentaflow.dominio.pacientes.PacienteRepositorio;
import ar.dentaflow.dominio.turnos.EstadoTurno;
import ar.dentaflow.dominio.usuarios.Rol;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Sección Pacientes del panel (C-27; spec panel-pacientes). Búsqueda paginada, ficha con resumen de asistencia e
 * historial de turnos. Aplica la regla de "propios" de la agenda (C-11, design D3): el rol profesional solo ve a los
 * pacientes con turnos suyos y solo esos turnos; un paciente ajeno responde 404 para no confirmar que existe. Nunca
 * escribe en los logs el texto buscado (Ley 25.326).
 */
@Service
public class ConsultaDePacientes {

    public static final int TAMANO_POR_DEFECTO = 10;
    public static final int TAMANO_MAXIMO = 50;

    static final String NO_ENCONTRADO = "No hay un paciente con ese id";

    private static final Pattern ESPACIOS = Pattern.compile("\\s+");
    private static final Pattern SEPARADORES_DE_DNI = Pattern.compile("[.\\s-]");
    private static final Pattern SOLO_DIGITOS = Pattern.compile("\\d+");

    private final LecturaDePacientes lectura;
    private final PacienteRepositorio pacientes;

    public ConsultaDePacientes(LecturaDePacientes lectura, PacienteRepositorio pacientes) {
        this.lectura = lectura;
        this.pacientes = pacientes;
    }

    @Transactional(readOnly = true)
    public PaginaDePacientes buscar(String texto, Integer pagina, Integer tamano, Rol rol, Long profesionalDelUsuario) {
        return buscar(texto, FiltroDePacientes.TODOS, pagina, tamano, rol, profesionalDelUsuario);
    }

    /** Búsqueda con el filtro rápido de C-29 y los indicadores de la sección, con el alcance del rol. */
    @Transactional(readOnly = true)
    public PaginaDePacientes buscar(String texto, FiltroDePacientes filtro, Integer pagina, Integer tamano, Rol rol,
            Long profesionalDelUsuario) {
        int paginaPedida = pagina == null ? 0 : pagina;
        int tamanoPedido = tamano == null ? TAMANO_POR_DEFECTO : tamano;
        Long profesional = alcance(rol, profesionalDelUsuario);
        CriterioDePacientes base = criterio(texto, profesional, paginaPedida, tamanoPedido);
        CriterioDePacientes criterio = new CriterioDePacientes(base.patron(), base.prefijoDni(), profesional,
                paginaPedida, tamanoPedido, filtro);
        return new PaginaDePacientes(lectura.buscar(criterio), lectura.contar(criterio), paginaPedida, tamanoPedido,
                lectura.indicadores(profesional));
    }

    @Transactional(readOnly = true)
    public FichaDePaciente ficha(long pacienteId, Rol rol, Long profesionalDelUsuario) {
        Long profesional = visible(pacienteId, rol, profesionalDelUsuario);
        Map<EstadoTurno, Long> porEstado = lectura.contarPorEstado(pacienteId, profesional);
        ResumenDeAsistencia resumen = new ResumenDeAsistencia(
                contar(porEstado, EstadoTurno.ASISTIO),
                contar(porEstado, EstadoTurno.PENDIENTE) + contar(porEstado, EstadoTurno.CONFIRMADO),
                contar(porEstado, EstadoTurno.CANCELADO),
                contar(porEstado, EstadoTurno.AUSENTE) + contar(porEstado, EstadoTurno.AUSENTE_CON_AVISO));
        return new FichaDePaciente(pacientes.buscarPorId(pacienteId)
                .orElseThrow(() -> new RecursoNoEncontradoException(NO_ENCONTRADO)), resumen);
    }

    @Transactional(readOnly = true)
    public List<TurnoDelHistorial> historial(long pacienteId, Rol rol, Long profesionalDelUsuario) {
        Long profesional = visible(pacienteId, rol, profesionalDelUsuario);
        return lectura.historial(pacienteId, profesional);
    }

    private Long visible(long pacienteId, Rol rol, Long profesionalDelUsuario) {
        Long profesional = alcance(rol, profesionalDelUsuario);
        if (!lectura.esVisible(pacienteId, profesional)) {
            throw new RecursoNoEncontradoException(NO_ENCONTRADO);
        }
        return profesional;
    }

    /** Profesional al que se limita la consulta: el del usuario si es profesional; ninguno para los demás roles. */
    private static Long alcance(Rol rol, Long profesionalDelUsuario) {
        if (rol != Rol.PROFESIONAL) {
            return null;
        }
        if (profesionalDelUsuario == null) {
            throw new AccessDeniedException("Tu usuario no está vinculado a un profesional");
        }
        return profesionalDelUsuario;
    }

    static CriterioDePacientes criterio(String texto, Long profesional, int pagina, int tamano) {
        String limpio = texto == null ? "" : ESPACIOS.matcher(texto.strip()).replaceAll(" ").toLowerCase(Locale.ROOT);
        if (limpio.isEmpty()) {
            return new CriterioDePacientes(null, null, profesional, pagina, tamano);
        }
        String escapado = limpio.replace("!", "!!").replace("%", "!%").replace("_", "!_");
        String digitos = SEPARADORES_DE_DNI.matcher(limpio).replaceAll("");
        String prefijoDni = SOLO_DIGITOS.matcher(digitos).matches() ? digitos + "%" : null;
        return new CriterioDePacientes("%" + escapado + "%", prefijoDni, profesional, pagina, tamano);
    }

    private static long contar(Map<EstadoTurno, Long> porEstado, EstadoTurno estado) {
        return porEstado.getOrDefault(estado, 0L);
    }
}
