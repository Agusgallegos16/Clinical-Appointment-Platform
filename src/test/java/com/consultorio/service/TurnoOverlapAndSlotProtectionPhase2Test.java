package com.consultorio.service;

import com.consultorio.domain.*;
import com.consultorio.dto.*;
import com.consultorio.repository.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class TurnoOverlapAndSlotProtectionPhase2Test {

    @Autowired
    private TurnoService turnoService;

    @Autowired
    private DisponibilidadService disponibilidadService;

    @Autowired
    private DoctorAgendaService doctorAgendaService;

    @Autowired
    private PlantillaAgendaService plantillaAgendaService;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private EspecialidadRepository especialidadRepository;

    @Autowired
    private SlotHorarioRepository slotHorarioRepository;

    @Autowired
    private TurnoRepository turnoRepository;

    @Autowired
    private Clock clock;

    private Doctor doctorA;
    private Doctor doctorB;
    private Paciente paciente1;
    private Paciente paciente2;
    private Especialidad cardiologia;
    private String emailDoctorA;
    private String emailPaciente1;

    @BeforeEach
    void setUp() {
        emailDoctorA = "docA_p2_" + UUID.randomUUID() + "@test.com";
        emailPaciente1 = "pac1_p2_" + UUID.randomUUID() + "@test.com";

        cardiologia = especialidadRepository.save(Especialidad.builder()
                .nombre("Cardiología P2 " + UUID.randomUUID())
                .descripcion("Cardiología")
                .build());

        doctorA = doctorRepository.save(Doctor.builder()
                .usuario(Usuario.builder()
                        .email(emailDoctorA)
                        .password("password123")
                        .rol(Rol.DOCTOR)
                        .activo(true)
                        .emailVerificado(true)
                        .build())
                .nombre("Martín")
                .apellido("Gómez")
                .especialidades(new HashSet<>(Set.of(cardiologia)))
                .disponibleParaTurnos(true)
                .build());

        doctorB = doctorRepository.save(Doctor.builder()
                .usuario(Usuario.builder()
                        .email("docB_p2_" + UUID.randomUUID() + "@test.com")
                        .password("password123")
                        .rol(Rol.DOCTOR)
                        .activo(true)
                        .emailVerificado(true)
                        .build())
                .nombre("Valeria")
                .apellido("Silva")
                .especialidades(new HashSet<>(Set.of(cardiologia)))
                .disponibleParaTurnos(true)
                .build());

        paciente1 = pacienteRepository.save(Paciente.builder()
                .usuario(Usuario.builder()
                        .email(emailPaciente1)
                        .password("password123")
                        .rol(Rol.PACIENTE)
                        .activo(true)
                        .emailVerificado(true)
                        .build())
                .nombre("Lucas")
                .apellido("Paz")
                .dni(44000000L + (long) (Math.random() * 1000000L))
                .telefono("1122334455")
                .fechaNacimiento(LocalDate.of(1992, 3, 15))
                .build());

        paciente2 = pacienteRepository.save(Paciente.builder()
                .usuario(Usuario.builder()
                        .email("pac2_p2_" + UUID.randomUUID() + "@test.com")
                        .password("password123")
                        .rol(Rol.PACIENTE)
                        .activo(true)
                        .emailVerificado(true)
                        .build())
                .nombre("Carla")
                .apellido("Ríos")
                .dni(45000000L + (long) (Math.random() * 1000000L))
                .telefono("1166778899")
                .fechaNacimiento(LocalDate.of(1994, 7, 22))
                .build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void autenticarComo(String email, String rol) {
        var auth = new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority("ROLE_" + rol))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("Persiste duracionMinutos del slot, oculta slots solapados en disponibilidad y bloquea doble reserva solapada")
    void reservarTurno_persisteDuracionYBloqueaSolapamientoDoctor() {
        LocalDate manana = LocalDate.now(clock).plusDays(1);

        // Slot de 45 min 09:00-09:45 y un slot solapado 09:30-10:00
        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorA).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(9, 0)).horaFin(LocalTime.of(9, 45))
                .duracionMinutos(45).esPuntual(true).build());
        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorA).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(9, 30)).horaFin(LocalTime.of(10, 0))
                .duracionMinutos(30).esPuntual(true).build());
        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorA).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(9, 45)).horaFin(LocalTime.of(10, 15))
                .duracionMinutos(30).esPuntual(true).build());

        autenticarComo("secretaria@test.com", "SECRETARIA");

        TurnoResponseDTO reservado = turnoService.reservarTurnoSecretaria(TurnoReservaSecretariaDTO.builder()
                .doctorId(doctorA.getId())
                .especialidadId(cardiologia.getId())
                .fechaHora(LocalDateTime.of(manana, LocalTime.of(9, 0)))
                .dni(paciente1.getDni())
                .nombre(paciente1.getNombre())
                .apellido(paciente1.getApellido())
                .telefono(paciente1.getTelefono())
                .tieneObraSocial(false)
                .build());

        assertThat(reservado.getDuracionMinutos()).isEqualTo(45);

        // Disponibilidad debe excluir 09:00 y 09:30 (solapado), manteniendo 09:45 libre
        List<SlotDisponibilidadDTO> disponibles = disponibilidadService.obtenerHorariosDisponibles(
                doctorA.getId(), manana, cardiologia.getId());
        assertThat(disponibles)
                .extracting(SlotDisponibilidadDTO::getHora)
                .containsExactly(LocalTime.of(9, 45));

        // Intentar reservar 09:30 para otro paciente debe fallar por solapamiento
        TurnoReservaSecretariaDTO solapado = TurnoReservaSecretariaDTO.builder()
                .doctorId(doctorA.getId())
                .especialidadId(cardiologia.getId())
                .fechaHora(LocalDateTime.of(manana, LocalTime.of(9, 30)))
                .dni(paciente2.getDni())
                .nombre(paciente2.getNombre())
                .apellido(paciente2.getApellido())
                .telefono(paciente2.getTelefono())
                .tieneObraSocial(false)
                .build();

        assertThatThrownBy(() -> turnoService.reservarTurnoSecretaria(solapado))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    @DisplayName("Bloquea reserva solapada del mismo paciente con un segundo profesional")
    void reservarTurno_mismoPacienteSolapadoConOtroDoctor_rechaza() {
        LocalDate manana = LocalDate.now(clock).plusDays(1);

        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorA).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(10, 0)).horaFin(LocalTime.of(10, 45))
                .duracionMinutos(45).esPuntual(true).build());
        slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorB).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(10, 30)).horaFin(LocalTime.of(11, 0))
                .duracionMinutos(30).esPuntual(true).build());

        autenticarComo(emailPaciente1, "PACIENTE");

        TurnoReservaDTO primero = new TurnoReservaDTO();
        primero.setDoctorId(doctorA.getId());
        primero.setPacienteId(paciente1.getId());
        primero.setEspecialidadId(cardiologia.getId());
        primero.setFechaHora(LocalDateTime.of(manana, LocalTime.of(10, 0)));
        primero.setTieneObraSocial(false);
        turnoService.reservarTurno(primero);

        TurnoReservaDTO segundo = new TurnoReservaDTO();
        segundo.setDoctorId(doctorB.getId());
        segundo.setPacienteId(paciente1.getId());
        segundo.setEspecialidadId(cardiologia.getId());
        segundo.setFechaHora(LocalDateTime.of(manana, LocalTime.of(10, 30)));
        segundo.setTieneObraSocial(false);

        assertThatThrownBy(() -> turnoService.reservarTurno(segundo))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("paciente");
    }

    @Test
    @DisplayName("crearSlotIndividual rechaza crear slot que se superpone con un turno iniciado antes")
    void crearSlotIndividual_superpuestoConTurnoPrevio_rechaza() {
        LocalDate manana = LocalDate.now(clock).plusDays(1);

        turnoRepository.save(Turno.builder()
                .doctor(doctorA)
                .paciente(paciente1)
                .especialidad(cardiologia)
                .fechaHora(LocalDateTime.of(manana, LocalTime.of(9, 0)))
                .duracionMinutos(45)
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        autenticarComo(emailDoctorA, "DOCTOR");

        CrearSlotIndividualDTO dto = new CrearSlotIndividualDTO();
        dto.setFecha(manana);
        dto.setHoraInicio(LocalTime.of(9, 30));
        dto.setDuracionMinutos(30);
        dto.setEspecialidadId(cardiologia.getId());

        assertThatThrownBy(() -> doctorAgendaService.crearSlotIndividual(doctorA.getId(), dto))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("turno activo");
    }

    @Test
    @DisplayName("eliminarSlotIndividual rechaza borrar un slot que tiene un turno activo reservado")
    void eliminarSlotIndividual_conTurnoActivo_rechaza() {
        LocalDate manana = LocalDate.now(clock).plusDays(1);

        SlotHorario slot = slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorA).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(11, 0)).horaFin(LocalTime.of(11, 30))
                .duracionMinutos(30).esPuntual(true).build());

        turnoRepository.save(Turno.builder()
                .doctor(doctorA)
                .paciente(paciente1)
                .especialidad(cardiologia)
                .fechaHora(LocalDateTime.of(manana, LocalTime.of(11, 0)))
                .duracionMinutos(30)
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        autenticarComo(emailDoctorA, "DOCTOR");

        assertThatThrownBy(() -> doctorAgendaService.eliminarSlotIndividual(slot.getId()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("turno activo");

        assertThat(slotHorarioRepository.findById(slot.getId())).isPresent();
    }

    @Test
    @DisplayName("limpiarHorariosSemana elimina slots libres pero preserva slots con turnos activos")
    void limpiarHorariosSemana_preservaOcupadosYLimpiaLibres() {
        LocalDate manana = LocalDate.now(clock).plusDays(1);

        SlotHorario ocupado = slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorA).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(14, 0)).horaFin(LocalTime.of(14, 30))
                .duracionMinutos(30).esPuntual(true).build());

        SlotHorario libre = slotHorarioRepository.save(SlotHorario.builder()
                .doctor(doctorA).especialidad(cardiologia).fecha(manana)
                .horaInicio(LocalTime.of(14, 30)).horaFin(LocalTime.of(15, 0))
                .duracionMinutos(30).esPuntual(true).build());

        turnoRepository.save(Turno.builder()
                .doctor(doctorA)
                .paciente(paciente1)
                .especialidad(cardiologia)
                .fechaHora(LocalDateTime.of(manana, LocalTime.of(14, 0)))
                .duracionMinutos(30)
                .estado(EstadoTurno.CONFIRMADO)
                .build());

        autenticarComo(emailDoctorA, "DOCTOR");

        doctorAgendaService.limpiarHorariosSemana(doctorA.getId(), manana, manana.plusDays(6));

        assertThat(slotHorarioRepository.findById(ocupado.getId())).isPresent();
        assertThat(slotHorarioRepository.findById(libre.getId())).isEmpty();
    }

    @Test
    @DisplayName("aplicarPlantilla sobre fecha con franja previa libre reemplaza slots sin error de colisión")
    void aplicarPlantilla_sobreFechaConSlotsPrevios_reemplazaSinColision() {
        LocalDate fechaFutura = LocalDate.now(clock).plusDays(5);
        autenticarComo(emailDoctorA, "DOCTOR");

        // Crear franja puntual previa 09:00-10:00
        HorarioAtencionDTO previo = new HorarioAtencionDTO();
        previo.setFecha(fechaFutura);
        previo.setHoraInicio(LocalTime.of(9, 0));
        previo.setHoraFin(LocalTime.of(10, 0));
        previo.setDuracionTurnoMinutos(30);
        previo.setEspecialidadId(cardiologia.getId());
        doctorAgendaService.agregarHorarioAtencion(doctorA.getId(), previo);

        // Crear plantilla 09:00-11:00
        DetallePlantillaDTO detalle = new DetallePlantillaDTO();
        detalle.setEspecialidadId(cardiologia.getId());
        detalle.setHoraInicio(LocalTime.of(9, 0));
        detalle.setHoraFin(LocalTime.of(11, 0));
        detalle.setDuracionTurnoMinutos(30);

        CrearPlantillaDTO crearPlantilla = new CrearPlantillaDTO();
        crearPlantilla.setNombre("Mañana Completa");
        crearPlantilla.setDescripcion("Bloque mañana");
        crearPlantilla.setDetalles(List.of(detalle));
        PlantillaAgenda plantilla = plantillaAgendaService.crearPlantilla(doctorA.getId(), crearPlantilla);

        // Re-aplicar plantilla sobre misma fecha NO debe chocar con los slots libres anteriores
        AplicarPlantillaDTO aplicar = new AplicarPlantillaDTO();
        aplicar.setPlantillaId(plantilla.getId());
        aplicar.setFecha(fechaFutura);

        List<HorarioAtencion> resultado = plantillaAgendaService.aplicarPlantilla(doctorA.getId(), aplicar);

        assertThat(resultado).hasSize(1);
        List<SlotHorario> slotsFinales = slotHorarioRepository.findByDoctorIdAndFecha(doctorA.getId(), fechaFutura);
        assertThat(slotsFinales)
                .extracting(SlotHorario::getHoraInicio)
                .containsExactlyInAnyOrder(
                        LocalTime.of(9, 0),
                        LocalTime.of(9, 30),
                        LocalTime.of(10, 0),
                        LocalTime.of(10, 30)
                );
    }

    @Test
    @DisplayName("B1: aplicarPlantilla y actualizarHorarioAtencion preservan slot con turno activo y crean slots circundantes")
    void aplicarPlantillaYActualizarHorario_conSlotOcupadoPreservado_sucedeCorrectamente() {
        LocalDate fechaA = LocalDate.now(clock).plusDays(6);
        LocalDate fechaB = LocalDate.now(clock).plusDays(7);
        autenticarComo(emailDoctorA, "DOCTOR");

        // Fecha A: franja previa 09:00-11:00 con turno confirmado a las 09:30
        HorarioAtencionDTO previoA = new HorarioAtencionDTO();
        previoA.setFecha(fechaA);
        previoA.setHoraInicio(LocalTime.of(9, 0));
        previoA.setHoraFin(LocalTime.of(11, 0));
        previoA.setDuracionTurnoMinutos(30);
        previoA.setEspecialidadId(cardiologia.getId());
        doctorAgendaService.agregarHorarioAtencion(doctorA.getId(), previoA);

        turnoRepository.save(Turno.builder()
                .doctor(doctorA).paciente(paciente1).especialidad(cardiologia)
                .fechaHora(LocalDateTime.of(fechaA, LocalTime.of(9, 30)))
                .duracionMinutos(30).estado(EstadoTurno.CONFIRMADO).build());

        // Aplicar plantilla 09:00-12:00 sobre fecha A con turno activo en 09:30
        DetallePlantillaDTO detalle = new DetallePlantillaDTO();
        detalle.setEspecialidadId(cardiologia.getId());
        detalle.setHoraInicio(LocalTime.of(9, 0));
        detalle.setHoraFin(LocalTime.of(12, 0));
        detalle.setDuracionTurnoMinutos(30);
        CrearPlantillaDTO crearPlantilla = new CrearPlantillaDTO();
        crearPlantilla.setNombre("Mañana Extendida");
        crearPlantilla.setDetalles(List.of(detalle));
        PlantillaAgenda plantilla = plantillaAgendaService.crearPlantilla(doctorA.getId(), crearPlantilla);

        AplicarPlantillaDTO aplicar = new AplicarPlantillaDTO();
        aplicar.setPlantillaId(plantilla.getId());
        aplicar.setFecha(fechaA);
        plantillaAgendaService.aplicarPlantilla(doctorA.getId(), aplicar);

        assertThat(slotHorarioRepository.findByDoctorIdAndFecha(doctorA.getId(), fechaA))
                .extracting(SlotHorario::getHoraInicio)
                .containsExactlyInAnyOrder(
                        LocalTime.of(9, 0), LocalTime.of(9, 30), LocalTime.of(10, 0),
                        LocalTime.of(10, 30), LocalTime.of(11, 0), LocalTime.of(11, 30)
                );

        // Fecha B: franja previa 09:00-11:00 con turno confirmado en 09:30, extendida via actualizarHorarioAtencion a 09:00-12:00
        HorarioAtencionDTO previoB = new HorarioAtencionDTO();
        previoB.setFecha(fechaB);
        previoB.setHoraInicio(LocalTime.of(9, 0));
        previoB.setHoraFin(LocalTime.of(11, 0));
        previoB.setDuracionTurnoMinutos(30);
        previoB.setEspecialidadId(cardiologia.getId());
        HorarioAtencion horarioB = doctorAgendaService.agregarHorarioAtencion(doctorA.getId(), previoB);

        turnoRepository.save(Turno.builder()
                .doctor(doctorA).paciente(paciente2).especialidad(cardiologia)
                .fechaHora(LocalDateTime.of(fechaB, LocalTime.of(9, 30)))
                .duracionMinutos(30).estado(EstadoTurno.CONFIRMADO).build());

        HorarioAtencionDTO editadoB = new HorarioAtencionDTO();
        editadoB.setFecha(fechaB);
        editadoB.setHoraInicio(LocalTime.of(9, 0));
        editadoB.setHoraFin(LocalTime.of(12, 0));
        editadoB.setDuracionTurnoMinutos(30);
        editadoB.setEspecialidadId(cardiologia.getId());
        doctorAgendaService.actualizarHorarioAtencion(horarioB.getId(), editadoB);

        assertThat(slotHorarioRepository.findByDoctorIdAndFecha(doctorA.getId(), fechaB))
                .extracting(SlotHorario::getHoraInicio)
                .containsExactlyInAnyOrder(
                        LocalTime.of(9, 0), LocalTime.of(9, 30), LocalTime.of(10, 0),
                        LocalTime.of(10, 30), LocalTime.of(11, 0), LocalTime.of(11, 30)
                );
    }

    @Test
    @DisplayName("Horario cercano a medianoche (23:00-23:55 con duración 30 min) no entra en bucle infinito")
    void agregarHorarioAtencion_cercaDeMedianoche_noBucleInfinito() {
        LocalDate fechaFutura = LocalDate.now(clock).plusDays(8);
        autenticarComo(emailDoctorA, "DOCTOR");

        HorarioAtencionDTO dto = new HorarioAtencionDTO();
        dto.setFecha(fechaFutura);
        dto.setHoraInicio(LocalTime.of(23, 0));
        dto.setHoraFin(LocalTime.of(23, 55));
        dto.setDuracionTurnoMinutos(30);
        dto.setEspecialidadId(cardiologia.getId());

        doctorAgendaService.agregarHorarioAtencion(doctorA.getId(), dto);

        assertThat(slotHorarioRepository.findByDoctorIdAndFecha(doctorA.getId(), fechaFutura))
                .extracting(SlotHorario::getHoraInicio)
                .containsExactly(LocalTime.of(23, 0));
    }
}
