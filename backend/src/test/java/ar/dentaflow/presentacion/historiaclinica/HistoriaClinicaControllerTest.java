package ar.dentaflow.presentacion.historiaclinica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ar.dentaflow.aplicacion.usuarios.ServicioDeUsuarios;
import ar.dentaflow.dominio.usuarios.Rol;
import ar.dentaflow.escenarios.EscenarioDeAgendaJdbc;
import ar.dentaflow.infraestructura.seguridad.EmisorDeTokensJwt;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Spec historia-clinica (C-28): consulta, antecedentes, evoluciones con versiones y autorización clínica por rol
 * (Ley 26.529 y Ley 25.326). Datos ficticios.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Historia clínica odontológica (HTTP)")
class HistoriaClinicaControllerTest {

    private static final String DIAGNOSTICO = "Caries oclusal profunda ficticia";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ServicioDeUsuarios usuarios;

    @Autowired
    private EmisorDeTokensJwt emisor;

    @Autowired
    private EntityManager em;

    private final ListAppender<ILoggingEvent> logs = new ListAppender<>();
    private final Logger raiz = (Logger) LoggerFactory.getLogger(org.slf4j.Logger.ROOT_LOGGER_NAME);

    private EscenarioDeAgendaJdbc escenario;
    private long laura;
    private long martin;
    private long sillon;
    private long prestacion;
    private long usuario;
    private long paciente;
    private long turnoAtendido;
    private String profesionalLaura;
    private String profesionalMartin;
    private String recepcion;
    private String admin;

    @BeforeEach
    void preparar() {
        escenario = new EscenarioDeAgendaJdbc(jdbc);
        laura = escenario.profesional();
        martin = escenario.profesional();
        sillon = escenario.sillon();
        prestacion = escenario.prestacion(30);
        usuario = escenario.usuario();
        paciente = escenario.paciente();
        turnoAtendido = turno(paciente, laura, "2026-11-20T13:00:00Z", "asistio");
        profesionalLaura = token(Rol.PROFESIONAL, laura);
        profesionalMartin = token(Rol.PROFESIONAL, martin);
        recepcion = token(Rol.RECEPCION, null);
        admin = token(Rol.ADMINISTRADOR, null);
        logs.start();
        raiz.addAppender(logs);
    }

    @AfterEach
    void soltarLogs() {
        raiz.detachAppender(logs);
    }

    private String token(Rol rol, Long profesionalId) {
        String email = rol.name().toLowerCase() + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        return "Bearer " + emisor.emitir(usuarios.crear(email, "contrasena-valida", rol, profesionalId).usuario()
                .getId()).token();
    }

    private long turno(long pacienteId, long profesionalId, String inicio, String estado) {
        Instant desde = Instant.parse(inicio);
        return escenario.turno(pacienteId, profesionalId, sillon, prestacion, desde, desde.plusSeconds(1800), estado,
                "recepcion", false, usuario, escenario.tokenNuevo());
    }

    private String ruta(long pacienteId) {
        return "/api/pacientes/" + pacienteId + "/historia-clinica";
    }

    private ResultActions consultar(long pacienteId, String bearer) throws Exception {
        return mockMvc.perform(get(ruta(pacienteId)).header(HttpHeaders.AUTHORIZATION, bearer));
    }

    private ResultActions registrar(long pacienteId, String cuerpo, String bearer) throws Exception {
        return mockMvc.perform(post(ruta(pacienteId) + "/evoluciones").header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private ResultActions editar(long pacienteId, long evolucionId, String cuerpo, String bearer) throws Exception {
        return mockMvc.perform(put(ruta(pacienteId) + "/evoluciones/" + evolucionId)
                .header(HttpHeaders.AUTHORIZATION, bearer).contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private ResultActions antecedentes(long pacienteId, String cuerpo, String bearer) throws Exception {
        return mockMvc.perform(put(ruta(pacienteId) + "/antecedentes").header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private static String evolucion(Long turnoId, String fecha, String pieza, String diagnostico) {
        return "{" + (turnoId == null ? "" : "\"turnoId\":" + turnoId + ",") + "\"fechaAtencion\":\"" + fecha
                + "\",\"piezaDental\":\"" + pieza + "\",\"diagnostico\":\"" + diagnostico
                + "\",\"tratamientoRealizado\":\"Restauración con resina compuesta\","
                + "\"indicacionesPostoperatorias\":\"No comer por dos horas\",\"observaciones\":null}";
    }

    private long registrarComoLaura() throws Exception {
        String cuerpo = registrar(paciente, evolucion(turnoAtendido, "2026-11-20", "36", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(cuerpo, "$.id")).longValue();
    }

    private long filas(String tabla) {
        em.flush();
        return jdbc.queryForObject("SELECT COUNT(*) FROM " + tabla + " WHERE paciente_id = ?", Long.class, paciente);
    }

    // ---- consulta ----

    @Test
    @DisplayName("un paciente sin historia devuelve antecedentes nulos, sin evoluciones y los turnos atendidos")
    void historiaVacia() throws Exception {
        consultar(paciente, profesionalLaura)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.antecedentes").value(nullValue()))
                .andExpect(jsonPath("$.evoluciones", hasSize(0)))
                .andExpect(jsonPath("$.puedeEscribir").value(true))
                .andExpect(jsonPath("$.turnosAtendidos", hasSize(1)))
                .andExpect(jsonPath("$.turnosAtendidos[0].id").value(turnoAtendido))
                .andExpect(jsonPath("$.turnosAtendidos[0].prestacion").isString());
    }

    @Test
    @DisplayName("recepción recibe 403 en todos los endpoints de historia clínica")
    void recepcionSinAcceso() throws Exception {
        consultar(paciente, recepcion).andExpect(status().isForbidden());
        antecedentes(paciente, "{\"alergias\":\"Látex\"}", recepcion).andExpect(status().isForbidden());
        registrar(paciente, evolucion(null, "2026-11-20", "36", DIAGNOSTICO), recepcion)
                .andExpect(status().isForbidden());
        editar(paciente, 1, evolucion(null, "2026-11-20", "36", DIAGNOSTICO), recepcion)
                .andExpect(status().isForbidden());
        mockMvc.perform(get(ruta(paciente) + "/evoluciones/1/versiones").header(HttpHeaders.AUTHORIZATION, recepcion))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("sin sesión responde 401")
    void sinSesion() throws Exception {
        mockMvc.perform(get(ruta(paciente))).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("el administrador consulta en modo auditoría y no puede escribir")
    void administradorSoloLectura() throws Exception {
        long id = registrarComoLaura();
        consultar(paciente, admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.puedeEscribir").value(false))
                .andExpect(jsonPath("$.turnosAtendidos", hasSize(0)))
                .andExpect(jsonPath("$.evoluciones[0].diagnostico").value(DIAGNOSTICO))
                .andExpect(jsonPath("$.evoluciones[0].puedeEditar").value(false));
        antecedentes(paciente, "{\"alergias\":\"Látex\"}", admin).andExpect(status().isForbidden());
        registrar(paciente, evolucion(null, "2026-11-20", "36", DIAGNOSTICO), admin).andExpect(status().isForbidden());
        editar(paciente, id, evolucion(null, "2026-11-20", "36", "Otro"), admin).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("el profesional sin turnos con el paciente recibe 404, igual que con un paciente inexistente")
    void pacienteAjenoNoSeConfirma() throws Exception {
        consultar(paciente, profesionalMartin).andExpect(status().isNotFound());
        consultar(Long.MAX_VALUE, profesionalLaura).andExpect(status().isNotFound());
        registrar(paciente, evolucion(null, "2026-11-20", "36", DIAGNOSTICO), profesionalMartin)
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("un profesional que todavía no atendió al paciente lee pero no escribe")
    void sinTurnoAtendidoNoEscribe() throws Exception {
        turno(paciente, martin, "2026-12-20T13:00:00Z", "confirmado");
        consultar(paciente, profesionalMartin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.puedeEscribir").value(false));
        registrar(paciente, evolucion(null, "2026-11-20", "36", DIAGNOSTICO), profesionalMartin)
                .andExpect(status().isForbidden());
        antecedentes(paciente, "{\"alergias\":\"Látex\"}", profesionalMartin).andExpect(status().isForbidden());
        assertThat(filas("evoluciones_clinicas")).isZero();
        assertThat(filas("fichas_clinicas")).isZero();
    }

    // ---- antecedentes ----

    @Test
    @DisplayName("el profesional que atendió crea y actualiza los antecedentes, y se guarda la versión anterior")
    void antecedentesConVersion() throws Exception {
        antecedentes(paciente, "{\"alergias\":\"Penicilina\",\"medicacionActual\":\"Enalapril 10 mg\"}",
                profesionalLaura)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.alergias").value("Penicilina"))
                .andExpect(jsonPath("$.medicacionActual").value("Enalapril 10 mg"))
                .andExpect(jsonPath("$.antecedentesMedicos").value(nullValue()))
                .andExpect(jsonPath("$.actualizadoPor.id").value(laura));
        antecedentes(paciente, "{\"alergias\":\"Penicilina y látex\"}", profesionalLaura)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alergias").value("Penicilina y látex"))
                .andExpect(jsonPath("$.medicacionActual").value(nullValue()));
        assertThat(filas("fichas_clinicas")).isEqualTo(1);
        assertThat(filas("fichas_clinicas_versiones")).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT alergias FROM fichas_clinicas_versiones WHERE paciente_id = ?",
                String.class, paciente)).isEqualTo("Penicilina");
        consultar(paciente, admin).andExpect(jsonPath("$.antecedentes.alergias").value("Penicilina y látex"));
    }

    @Test
    @DisplayName("unas alergias de más de 1000 caracteres responden 400 sin repetir el texto")
    void antecedentesDemasiadoLargos() throws Exception {
        String largo = "polen".repeat(201);
        antecedentes(paciente, "{\"alergias\":\"" + largo + "\"}", profesionalLaura)
                .andExpect(status().isBadRequest())
                .andExpect(content().string(org.hamcrest.Matchers.not(containsString("polenpolen"))));
    }

    // ---- evoluciones ----

    @Test
    @DisplayName("registra una evolución vinculada a su turno atendido y la lista en orden descendente")
    void registraEvolucion() throws Exception {
        registrar(paciente, evolucion(null, "2026-11-10", "general", "Control de rutina"), profesionalLaura)
                .andExpect(status().isCreated());
        registrar(paciente, evolucion(turnoAtendido, "2026-11-20", "36", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.piezaDental").value("36"))
                .andExpect(jsonPath("$.turnoId").value(turnoAtendido))
                .andExpect(jsonPath("$.profesional.id").value(laura))
                .andExpect(jsonPath("$.puedeEditar").value(true))
                .andExpect(jsonPath("$.editada").value(false));
        consultar(paciente, profesionalLaura)
                .andExpect(jsonPath("$.evoluciones", hasSize(2)))
                .andExpect(jsonPath("$.evoluciones[0].fechaAtencion").value("2026-11-20"))
                .andExpect(jsonPath("$.evoluciones[1].piezaDental").value("general"));
    }

    @Test
    @DisplayName("rechaza una pieza fuera de la nomenclatura FDI y una fecha futura")
    void piezaYFechaInvalidas() throws Exception {
        registrar(paciente, evolucion(null, "2026-11-20", "19", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isBadRequest());
        registrar(paciente, evolucion(null, "2099-01-01", "36", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isBadRequest());
        assertThat(filas("evoluciones_clinicas")).isZero();
    }

    @Test
    @DisplayName("rechaza un turno de otro paciente, no atendido o de otra fecha")
    void turnoInvalido() throws Exception {
        long otroPaciente = escenario.paciente();
        long ajeno = turno(otroPaciente, laura, "2026-11-21T13:00:00Z", "asistio");
        long confirmado = turno(paciente, laura, "2026-11-25T13:00:00Z", "confirmado");
        registrar(paciente, evolucion(ajeno, "2026-11-21", "36", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isBadRequest());
        registrar(paciente, evolucion(confirmado, "2026-11-25", "36", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isBadRequest());
        registrar(paciente, evolucion(turnoAtendido, "2026-11-19", "36", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isBadRequest());
        assertThat(filas("evoluciones_clinicas")).isZero();
    }

    @Test
    @DisplayName("el autor edita su evolución y la versión anterior queda guardada")
    void editaConVersiones() throws Exception {
        long id = registrarComoLaura();
        editar(paciente, id, evolucion(turnoAtendido, "2026-11-20", "37", "Caries corregida"), profesionalLaura)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.diagnostico").value("Caries corregida"))
                .andExpect(jsonPath("$.piezaDental").value("37"))
                .andExpect(jsonPath("$.editada").value(true))
                .andExpect(jsonPath("$.versiones").value(1));
        mockMvc.perform(get(ruta(paciente) + "/evoluciones/" + id + "/versiones")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].diagnostico").value(DIAGNOSTICO))
                .andExpect(jsonPath("$[0].piezaDental").value("36"))
                .andExpect(jsonPath("$[0].reemplazadoEn").isString());
    }

    @Test
    @DisplayName("otro profesional que también atendió al paciente no puede editar la evolución ajena")
    void soloElAutorEdita() throws Exception {
        long id = registrarComoLaura();
        turno(paciente, martin, "2026-11-22T13:00:00Z", "asistio");
        consultar(paciente, profesionalMartin)
                .andExpect(jsonPath("$.puedeEscribir").value(true))
                .andExpect(jsonPath("$.evoluciones[0].puedeEditar").value(false));
        editar(paciente, id, evolucion(null, "2026-11-20", "36", "Cambio ajeno"), profesionalMartin)
                .andExpect(status().isForbidden());
        em.flush();
        assertThat(jdbc.queryForObject("SELECT diagnostico FROM evoluciones_clinicas WHERE id = ?", String.class, id))
                .isEqualTo(DIAGNOSTICO);
    }

    @Test
    @DisplayName("una evolución de otro paciente responde 404")
    void evolucionDeOtroPaciente() throws Exception {
        long id = registrarComoLaura();
        long otroPaciente = escenario.paciente();
        turno(otroPaciente, laura, "2026-11-23T13:00:00Z", "asistio");
        editar(otroPaciente, id, evolucion(null, "2026-11-23", "36", "Cruce"), profesionalLaura)
                .andExpect(status().isNotFound());
    }

    // ---- baja y privacidad ----

    @Test
    @DisplayName("la historia de un paciente anonimizado se conserva pero el panel responde 404")
    void pacienteAnonimizado() throws Exception {
        registrarComoLaura();
        em.flush();
        jdbc.update("UPDATE paciente SET anonimizado_en = ?, anonimizado_por = ? WHERE id = ?",
                Timestamp.from(Instant.parse("2026-12-01T12:00:00Z")), usuario, paciente);
        consultar(paciente, profesionalLaura).andExpect(status().isNotFound());
        consultar(paciente, admin).andExpect(status().isNotFound());
        registrar(paciente, evolucion(null, "2026-11-20", "36", DIAGNOSTICO), profesionalLaura)
                .andExpect(status().isNotFound());
        assertThat(filas("evoluciones_clinicas")).isEqualTo(1);
    }

    @Test
    @DisplayName("los logs registran solo ids, nunca el contenido clínico")
    void contenidoFueraDeLosLogs() throws Exception {
        antecedentes(paciente, "{\"alergias\":\"Alergia ficticia al ibuprofeno\"}", profesionalLaura)
                .andExpect(status().isOk());
        registrarComoLaura();
        consultar(paciente, admin).andExpect(status().isOk());
        assertThat(logs.list).extracting(ILoggingEvent::getFormattedMessage)
                .anySatisfy(mensaje -> assertThat(mensaje).contains("Historia clínica del paciente " + paciente))
                .noneSatisfy(mensaje -> assertThat(mensaje).containsAnyOf(DIAGNOSTICO, "ibuprofeno"));
    }

    @Test
    @DisplayName("la documentación OpenAPI publica los endpoints de historia clínica")
    void openApi() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/pacientes/{id}/historia-clinica'].get").exists())
                .andExpect(jsonPath("$.paths['/api/pacientes/{id}/historia-clinica/antecedentes'].put").exists())
                .andExpect(jsonPath("$.paths['/api/pacientes/{id}/historia-clinica/evoluciones'].post").exists())
                .andExpect(jsonPath("$.paths['/api/pacientes/{id}/historia-clinica/evoluciones/{evolucionId}'].put")
                        .exists())
                .andExpect(jsonPath(
                        "$.paths['/api/pacientes/{id}/historia-clinica/evoluciones/{evolucionId}/versiones'].get")
                        .exists());
    }
}
