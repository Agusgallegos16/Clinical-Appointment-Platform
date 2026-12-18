package com.consultorio.controller;

import com.consultorio.domain.*;
import com.consultorio.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TurnoBusquedaDoctorControllerTest {

    private static final String DOCTOR_A_EMAIL = "doc.a.busq@test.com";
    private static final String DOCTOR_B_EMAIL = "doc.b.busq@test.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TurnoRepository turnoRepository;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private EspecialidadRepository especialidadRepository;

    private Doctor doctorA;
    private Doctor doctorB;
    private Turno turnoDoctorAFuturoConfirmado;
    private Turno turnoDoctorAFuturoCancelado;
    private Turno turnoDoctorAPasadoCompletado;
    private Turno turnoDoctorAMenorSinDni;
    private Turno turnoDoctorBMismoPaciente;
    private Turno turnoDoctorBOtroPacienteMismoApellido;

    @BeforeEach
    void setUp() {
        Especialidad especialidad = especialidadRepository.save(Especialidad.builder()
                .nombre("Clínica Médica Busq Doc " + UUID.randomUUID())
                .descripcion("Especialidad de prueba búsqueda doctor")
                .build());

        Usuario usuarioDoctorA = Usuario.builder()
                .email(DOCTOR_A_EMAIL)
                .password("password123")
                .rol(Rol.DOCTOR)
                .activo(true)
                .emailVerificado(true)
                .build();

        doctorA = doctorRepository.save(Doctor.builder()
                .usuario(usuarioDoctorA)
                .nombre("Elena")
                .apellido("Méndez")
                .especialidades(Set.of(especialidad))
                .disponibleParaTurnos(true)
                .build());

        Usuario usuarioDoctorB = Usuario.builder()
                .email(DOCTOR_B_EMAIL)
                .password("password123")
                .rol(Rol.DOCTOR)
                .activo(true)
                .emailVerificado(true)
                .build();

        doctorB = doctorRepository.save(Doctor.builder()
                .usuario(usuarioDoctorB)
                .nombre("Martín")
                .apellido("Rojas")
                .especialidades(Set.of(especialidad))
                .disponibleParaTurnos(true)
                .build());

        Usuario usuarioPacienteCompartido = Usuario.builder()
                .email("carlos.docbusq." + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        Paciente pacienteCompartido = pacienteRepository.save(Paciente.builder()
                .usuario(usuarioPacienteCompartido)
                .nombre("Carlos")
                .apellido("Quinteros")
                .dni(41888999L)
                .telefono("1144445555")
                .fechaNacimiento(LocalDate.of(1988, 3, 12))
                .build());

        Usuario usuarioPacienteExclusivoB = Usuario.builder()
                .email("lucia.docbusq." + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        Paciente pacienteExclusivoB = pacienteRepository.save(Paciente.builder()
                .usuario(usuarioPacienteExclusivoB)
                .nombre("Lucía")
                .apellido("Quinteros")
                .dni(42777666L)
                .telefono("1166667777")
                .fechaNacimiento(LocalDate.of(1992, 6, 15))
                .build());

        Usuario usuarioTutor = Usuario.builder()
                .email("tutor.docbusq." + UUID.randomUUID() + "@test.com")
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        Paciente tutor = pacienteRepository.save(Paciente.builder()
                .usuario(usuarioTutor)
                .nombre("Valeria")
                .apellido("Sosa")
                .dni(32999111L)
                .telefono("1199990000")
                .fechaNacimiento(LocalDate.of(1985, 7, 20))
                .build());

        Paciente menorSinDni = pacienteRepository.save(Paciente.builder()
                .nombre("Benjamín")
                .apellido("Sosa")
                .dni(null)
                .telefono(null)
                .email(null)
                .tutor(tutor)
                .fechaNacimiento(LocalDate.of(2019, 1, 10))
                .build());

        LocalDateTime base = LocalDateTime.now().withSecond(0).withNano(0);

        turnoDoctorAFuturoConfirmado = turnoRepository.save(Turno.builder()
                .paciente(pacienteCompartido)
                .doctor(doctorA)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(2))
                .estado(EstadoTurno.CONFIRMADO)
                .motivoConsulta("Control de presión")
                .tieneObraSocial(true)
                .obraSocial("Swiss Medical")
                .build());

        turnoDoctorAFuturoCancelado = turnoRepository.save(Turno.builder()
                .paciente(pacienteCompartido)
                .doctor(doctorA)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(10))
                .estado(EstadoTurno.CANCELADO)
                .motivoConsulta("Revisión laboratorio")
                .motivoCancelacion("Reprograma viaje")
                .tieneObraSocial(true)
                .obraSocial("Swiss Medical")
                .build());

        turnoDoctorAPasadoCompletado = turnoRepository.save(Turno.builder()
                .paciente(pacienteCompartido)
                .doctor(doctorA)
                .especialidad(especialidad)
                .fechaHora(base.minusDays(5))
                .estado(EstadoTurno.COMPLETADO)
                .motivoConsulta("Chequeo previo")
                .tieneObraSocial(false)
                .obraSocial("Particular / Sin Obra Social")
                .build());

        turnoDoctorAMenorSinDni = turnoRepository.save(Turno.builder()
                .paciente(menorSinDni)
                .doctor(doctorA)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(3))
                .estado(EstadoTurno.CONFIRMADO)
                .motivoConsulta("Control pediátrico")
                .tieneObraSocial(true)
                .obraSocial("OSDE")
                .build());

        turnoDoctorBMismoPaciente = turnoRepository.save(Turno.builder()
                .paciente(pacienteCompartido)
                .doctor(doctorB)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(4))
                .estado(EstadoTurno.CONFIRMADO)
                .motivoConsulta("Consulta otro profesional")
                .tieneObraSocial(true)
                .obraSocial("Swiss Medical")
                .build());

        turnoDoctorBOtroPacienteMismoApellido = turnoRepository.save(Turno.builder()
                .paciente(pacienteExclusivoB)
                .doctor(doctorB)
                .especialidad(especialidad)
                .fechaHora(base.plusDays(5))
                .estado(EstadoTurno.CONFIRMADO)
                .motivoConsulta("Control exclusivo B")
                .tieneObraSocial(false)
                .obraSocial("Particular / Sin Obra Social")
                .build());
    }

    @Test
    @DisplayName("Sin autenticación responde 401")
    void buscarTurnosDoctor_SinAuth_Retorna401() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar").param("q", "Quinteros"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "paciente@test.com", roles = {"PACIENTE"})
    @DisplayName("Rol PACIENTE recibe 403 Forbidden")
    void buscarTurnosDoctor_RolPaciente_Retorna403() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar").param("q", "Quinteros"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "secretaria@test.com", roles = {"SECRETARIA"})
    @DisplayName("Rol SECRETARIA recibe 403 Forbidden")
    void buscarTurnosDoctor_RolSecretaria_Retorna403() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar").param("q", "Quinteros"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@test.com", roles = {"ADMIN"})
    @DisplayName("Rol ADMIN recibe 403 Forbidden en endpoint exclusivo de doctor")
    void buscarTurnosDoctor_RolAdmin_Retorna403() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar").param("q", "Quinteros"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = DOCTOR_A_EMAIL, roles = {"DOCTOR"})
    @DisplayName("Doctor autenticado solo ve sus propios turnos y nunca los de otro doctor aunque compartan paciente o apellido")
    void buscarTurnosDoctor_AislamientoEstrictoPorDoctor() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "Quinteros")
                        .param("alcance", "TODOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(3)))
                .andExpect(jsonPath("$.content[*].id", contains(
                        turnoDoctorAFuturoCancelado.getId().toString(),
                        turnoDoctorAFuturoConfirmado.getId().toString(),
                        turnoDoctorAPasadoCompletado.getId().toString())))
                .andExpect(jsonPath("$.content[*].doctorId", everyItem(is(doctorA.getId().toString()))))
                .andExpect(jsonPath("$.content[*].id", not(hasItem(turnoDoctorBMismoPaciente.getId().toString()))))
                .andExpect(jsonPath("$.content[*].id", not(hasItem(turnoDoctorBOtroPacienteMismoApellido.getId().toString()))));
    }

    @Test
    @WithMockUser(username = DOCTOR_A_EMAIL, roles = {"DOCTOR"})
    @DisplayName("Intento IDOR enviando doctorId de otro profesional por query param es ignorado completamente")
    void buscarTurnosDoctor_ParametroDoctorIdExterno_EsIgnorado() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "Quinteros")
                        .param("alcance", "PROXIMOS")
                        .param("doctorId", doctorB.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(2)))
                .andExpect(jsonPath("$.content[*].doctorId", everyItem(is(doctorA.getId().toString()))))
                .andExpect(jsonPath("$.content[*].id", not(hasItem(turnoDoctorBMismoPaciente.getId().toString()))));
    }

    @Test
    @WithMockUser(username = DOCTOR_B_EMAIL, roles = {"DOCTOR"})
    @DisplayName("Doctor B ve únicamente sus propios turnos al buscar por DNI")
    void buscarTurnosDoctor_DoctorB_DniConPuntos_SoloSusTurnos() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "41.888.999")
                        .param("alcance", "TODOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoDoctorBMismoPaciente.getId().toString())))
                .andExpect(jsonPath("$.content[0].doctorId", is(doctorB.getId().toString())));
    }

    @Test
    @WithMockUser(username = DOCTOR_A_EMAIL, roles = {"DOCTOR"})
    @DisplayName("Doctor filtra por estado, alcance PASADOS, rango de fechas y paginación")
    void buscarTurnosDoctor_FiltrosYPaginacion() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "41888")
                        .param("alcance", "TODOS")
                        .param("estado", "CONFIRMADO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoDoctorAFuturoConfirmado.getId().toString())));

        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "quinteros carlos")
                        .param("alcance", "PASADOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoDoctorAPasadoCompletado.getId().toString())));

        LocalDate desde = turnoDoctorAFuturoConfirmado.getFechaHora().toLocalDate();
        LocalDate hasta = desde.plusDays(1);
        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "Quinteros")
                        .param("alcance", "TODOS")
                        .param("fechaDesde", desde.toString())
                        .param("fechaHasta", hasta.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoDoctorAFuturoConfirmado.getId().toString())));

        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "Quinteros")
                        .param("alcance", "TODOS")
                        .param("page", "1")
                        .param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(3)))
                .andExpect(jsonPath("$.totalPages", is(2)))
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoDoctorAPasadoCompletado.getId().toString())));
    }

    @Test
    @WithMockUser(username = DOCTOR_A_EMAIL, roles = {"DOCTOR"})
    @DisplayName("Menor sin DNI hereda teléfono y email del tutor y comodines % se escapan")
    void buscarTurnosDoctor_MenorSinDniYWildcardsEscapados() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "benjamín sosa")
                        .param("alcance", "PROXIMOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].id", is(turnoDoctorAMenorSinDni.getId().toString())))
                .andExpect(jsonPath("$.content[0].pacienteDni").doesNotExist())
                .andExpect(jsonPath("$.content[0].pacienteTelefono", is("1199990000")))
                .andExpect(jsonPath("$.content[0].pacienteEmail", containsString("tutor.docbusq.")));

        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "%%")
                        .param("alcance", "TODOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(0)));
    }

    @Test
    @WithMockUser(username = DOCTOR_A_EMAIL, roles = {"DOCTOR"})
    @DisplayName("Parámetros inválidos (q corto, estado inválido, fecha inválida) responden 400")
    void buscarTurnosDoctor_ParametrosInvalidos_Retorna400() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar").param("q", "a"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));

        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "Quinteros")
                        .param("estado", "INEXISTENTE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));

        mockMvc.perform(get("/api/turnos/doctor/buscar")
                        .param("q", "Quinteros")
                        .param("fechaDesde", "2026-99-99"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)));
    }

    @Test
    @WithMockUser(username = "huerfano.doctor@test.com", roles = {"DOCTOR"})
    @DisplayName("Usuario con rol DOCTOR sin perfil Doctor asociado no filtra ni expone turnos")
    void buscarTurnosDoctor_SinPerfilDoctor_RetornaErrorSinExponerDatos() throws Exception {
        mockMvc.perform(get("/api/turnos/doctor/buscar").param("q", "Quinteros"))
                .andExpect(status().isBadRequest());
    }
}
