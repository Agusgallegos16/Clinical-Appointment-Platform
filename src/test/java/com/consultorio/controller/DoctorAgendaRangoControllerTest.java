package com.consultorio.controller;

import com.consultorio.domain.*;
import com.consultorio.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class DoctorAgendaRangoControllerTest {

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

    private String emailDoctor;
    private String emailOtroDoctor;
    private String emailPaciente;
    private Doctor doctor;
    private Doctor otroDoctor;
    private Paciente paciente;
    private Especialidad especialidad;

    @BeforeEach
    void setUp() {
        emailDoctor = "doc_rango_" + UUID.randomUUID() + "@test.com";
        emailOtroDoctor = "otro_doc_rango_" + UUID.randomUUID() + "@test.com";
        emailPaciente = "pac_rango_" + UUID.randomUUID() + "@test.com";

        especialidad = especialidadRepository.save(Especialidad.builder()
                .nombre("Clínica Médica Rango " + UUID.randomUUID())
                .descripcion("Especialidad test agenda rango")
                .build());

        Usuario usuarioDoctor = Usuario.builder()
                .email(emailDoctor)
                .password("password123")
                .rol(Rol.DOCTOR)
                .activo(true)
                .emailVerificado(true)
                .build();

        doctor = doctorRepository.save(Doctor.builder()
                .usuario(usuarioDoctor)
                .nombre("Laura")
                .apellido("Méndez")
                .especialidades(Set.of(especialidad))
                .disponibleParaTurnos(true)
                .build());

        Usuario usuarioOtroDoctor = Usuario.builder()
                .email(emailOtroDoctor)
                .password("password123")
                .rol(Rol.DOCTOR)
                .activo(true)
                .emailVerificado(true)
                .build();

        otroDoctor = doctorRepository.save(Doctor.builder()
                .usuario(usuarioOtroDoctor)
                .nombre("Carlos")
                .apellido("Pérez")
                .especialidades(Set.of(especialidad))
                .disponibleParaTurnos(true)
                .build());

        Usuario usuarioPaciente = Usuario.builder()
                .email(emailPaciente)
                .password("password123")
                .rol(Rol.PACIENTE)
                .activo(true)
                .emailVerificado(true)
                .build();

        paciente = pacienteRepository.save(Paciente.builder()
                .usuario(usuarioPaciente)
                .nombre("Juan")
                .apellido("Gómez")
                .dni(40000000L + (long) (Math.random() * 1000000L))
                .telefono("1122334455")
                .fechaNacimiento(LocalDate.of(1991, 4, 12))
                .build());
    }

    @Test
    @DisplayName("Doctor autenticado obtiene sus turnos no cancelados del rango ordenados cronológicamente")
    void obtenerAgendaRango_DoctorPropio_RetornaTurnosNoCanceladosOrdenados() throws Exception {
        LocalDate lunes = LocalDate.of(2026, 12, 7);
        LocalDate miercoles = LocalDate.of(2026, 12, 9);
        LocalDate domingo = LocalDate.of(2026, 12, 13);
        LocalDate fueraDeRango = LocalDate.of(2026, 12, 15);

        Turno tMiercoles = turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(miercoles, java.time.LocalTime.of(11, 0)))
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        Turno tLunesCompletado = turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(lunes, java.time.LocalTime.of(9, 0)))
                .estado(EstadoTurno.COMPLETADO)
                .build());

        Turno tDomingoPendiente = turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(domingo, java.time.LocalTime.of(18, 30)))
                .estado(EstadoTurno.PENDIENTE)
                .build());

        // Excluido: cancelado dentro del rango
        turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(lunes, java.time.LocalTime.of(10, 0)))
                .estado(EstadoTurno.CANCELADO)
                .motivoCancelacion("Reprogramado")
                .build());

        // Excluido: fuera del rango
        turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(fueraDeRango, java.time.LocalTime.of(9, 0)))
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", lunes.toString())
                        .param("hasta", domingo.toString())
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].id", is(tLunesCompletado.getId().toString())))
                .andExpect(jsonPath("$[1].id", is(tMiercoles.getId().toString())))
                .andExpect(jsonPath("$[2].id", is(tDomingoPendiente.getId().toString())));
    }

    @Test
    @DisplayName("Otro doctor recibe 403 Forbidden (protección IDOR)")
    void obtenerAgendaRango_OtroDoctor_Retorna403() throws Exception {
        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-07")
                        .param("hasta", "2026-12-13")
                        .with(user(emailOtroDoctor).roles("DOCTOR")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Paciente recibe 403 Forbidden al consultar agenda de rango")
    void obtenerAgendaRango_Paciente_Retorna403() throws Exception {
        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-07")
                        .param("hasta", "2026-12-13")
                        .with(user(emailPaciente).roles("PACIENTE")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Secretaría y Admin pueden consultar la agenda por rango del doctor")
    void obtenerAgendaRango_SecretariaYAdmin_Retorna200() throws Exception {
        LocalDate dia = LocalDate.of(2026, 12, 8);
        turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(dia, java.time.LocalTime.of(10, 0)))
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-07")
                        .param("hasta", "2026-12-13")
                        .with(user("secretaria@test.com").roles("SECRETARIA")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-07")
                        .param("hasta", "2026-12-13")
                        .with(user("admin@test.com").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    @DisplayName("Retorna 400 Bad Request cuando hasta es anterior a desde")
    void obtenerAgendaRango_HastaAnteriorADesde_Retorna400() throws Exception {
        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-13")
                        .param("hasta", "2026-12-07")
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Retorna 400 Bad Request cuando el rango supera 93 días")
    void obtenerAgendaRango_RangoExcede93Dias_Retorna400() throws Exception {
        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-01")
                        .param("hasta", "2027-04-01")
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("El endpoint diario existente /agenda?fecha= mantiene su comportamiento intacto")
    void obtenerAgendaDiariaExistente_ComportamientoPreservado() throws Exception {
        LocalDate dia = LocalDate.of(2026, 12, 8);
        Turno t = turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(dia, java.time.LocalTime.of(14, 0)))
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        mockMvc.perform(get("/api/doctores/{id}/agenda", doctor.getId())
                        .param("fecha", dia.toString())
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id", is(t.getId().toString())));
    }

    @Test
    @DisplayName("Petición sin autenticar recibe 401 Unauthorized")
    void obtenerAgendaRango_SinAutenticar_Retorna401() throws Exception {
        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-07")
                        .param("hasta", "2026-12-13"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Doctor consultando UUID inexistente recibe 403 fail-closed; Admin recibe 400")
    void obtenerAgendaRango_DoctorInexistente_FailClosed403ParaDoctor() throws Exception {
        UUID idInexistente = UUID.randomUUID();

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", idInexistente)
                        .param("desde", "2026-12-07")
                        .param("hasta", "2026-12-13")
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", idInexistente)
                        .param("desde", "2026-12-07")
                        .param("hasta", "2026-12-13")
                        .with(user("admin@test.com").roles("ADMIN")))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Autorización tiene prioridad sobre validación de rango inválido (403, no 400)")
    void obtenerAgendaRango_OtroDoctorConRangoInvalido_Retorna403() throws Exception {
        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", "2026-12-13")
                        .param("hasta", "2026-12-07")
                        .with(user(emailOtroDoctor).roles("DOCTOR")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Bordes exactos: mismo día (0 días) y 93 días pasan 200; 94 días falla 400")
    void obtenerAgendaRango_BordesExactosDeRango() throws Exception {
        LocalDate base = LocalDate.of(2026, 12, 1);

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", base.toString())
                        .param("hasta", base.toString())
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", base.toString())
                        .param("hasta", base.plusDays(93).toString())
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", base.toString())
                        .param("hasta", base.plusDays(94).toString())
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Aislamiento de datos: excluye turnos de otro doctor, incluye AUSENTE y borde 23:59")
    void obtenerAgendaRango_AislamientoYAusenteYBordeDiaFinal() throws Exception {
        LocalDate inicio = LocalDate.of(2026, 12, 7);
        LocalDate fin = LocalDate.of(2026, 12, 13);

        Turno ausente = turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(inicio, java.time.LocalTime.of(8, 0)))
                .estado(EstadoTurno.AUSENTE)
                .build());

        Turno bordeFin = turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(fin, java.time.LocalTime.of(23, 59)))
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        // Turno justo al inicio del día siguiente (excluido)
        turnoRepository.save(Turno.builder()
                .doctor(doctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(fin.plusDays(1), java.time.LocalTime.of(0, 0)))
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        // Turno de otro doctor en el mismo rango (excluido)
        turnoRepository.save(Turno.builder()
                .doctor(otroDoctor).paciente(paciente).especialidad(especialidad)
                .fechaHora(LocalDateTime.of(inicio, java.time.LocalTime.of(9, 0)))
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        mockMvc.perform(get("/api/doctores/{id}/agenda/rango", doctor.getId())
                        .param("desde", inicio.toString())
                        .param("hasta", fin.toString())
                        .with(user(emailDoctor).roles("DOCTOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id", is(ausente.getId().toString())))
                .andExpect(jsonPath("$[1].id", is(bordeFin.getId().toString())));
    }
}
