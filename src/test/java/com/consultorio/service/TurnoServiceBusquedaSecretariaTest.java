package com.consultorio.service;

import com.consultorio.domain.*;
import com.consultorio.dto.TurnoBusquedaSecretariaDTO;
import com.consultorio.repository.TurnoRepository;
import com.consultorio.security.SecurityUtils;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.hibernate.query.criteria.JpaExpression;
import org.hibernate.query.criteria.JpaPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TurnoServiceBusquedaSecretariaTest {

    private static final ZoneId CLINIC_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");
    private static final Clock FIXED_CLOCK = Clock.fixed(
            Instant.parse("2026-11-29T15:00:00Z"), // 12:00:00 in America/Argentina/Buenos_Aires
            CLINIC_ZONE
    );

    @Mock
    private TurnoRepository turnoRepository;
    @Mock
    private PacienteService pacienteService;
    @Mock
    private DoctorService doctorService;
    @Mock
    private EspecialidadService especialidadService;
    @Mock
    private SecurityUtils securityUtils;
    @Mock
    private ApplicationEventPublisher eventPublisher;
    @Mock
    private AuditLogService auditLogService;

    private TurnoService turnoService;

    @BeforeEach
    void setUp() {
        turnoService = new TurnoService(
                turnoRepository,
                pacienteService,
                doctorService,
                especialidadService,
                securityUtils,
                eventPublisher,
                auditLogService,
                FIXED_CLOCK
        );
    }

    @Test
    @DisplayName("Normaliza DNI con puntos y espacios, usa reloj de clínica en PROXIMOS y mapea contacto del tutor")
    @SuppressWarnings({"unchecked", "rawtypes"})
    void buscarTurnosSecretaria_DniConPuntosYEspacios_NormalizaYConsultaPorDni() {
        Turno turno = crearTurnoConMenorYTutor();
        when(turnoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(turno)));

        Page<TurnoBusquedaSecretariaDTO> resultado = turnoService.buscarTurnosSecretaria(
                " 35.123.456 ", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20);

        assertEquals(1, resultado.getTotalElements());
        TurnoBusquedaSecretariaDTO dto = resultado.getContent().get(0);
        assertEquals("Mateo Gómez", dto.getPacienteNombre());
        assertEquals("1155556666", dto.getPacienteTelefono());
        assertEquals("tutor@test.com", dto.getPacienteEmail());

        ArgumentCaptor<Specification<Turno>> specCaptor = ArgumentCaptor.forClass(Specification.class);
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(turnoRepository).findAll(specCaptor.capture(), pageableCaptor.capture());

        assertEquals(Sort.Direction.ASC, pageableCaptor.getValue().getSort().getOrderFor("fechaHora").getDirection());

        // Verify Criteria predicates built by Specification (including real SQL CAST via HibernateCriteriaBuilder)
        Root<Turno> root = mock(Root.class);
        CriteriaQuery<?> cq = mock(CriteriaQuery.class);
        HibernateCriteriaBuilder cb = mock(HibernateCriteriaBuilder.class);
        Join pacienteJoin = mock(Join.class);
        JpaPath dniPath = mock(JpaPath.class);
        JpaExpression dniStringExpr = mock(JpaExpression.class);
        Path fechaHoraPath = mock(Path.class);

        when(root.join("paciente", JoinType.INNER)).thenReturn(pacienteJoin);
        when(pacienteJoin.get("dni")).thenReturn(dniPath);
        when(cb.cast(dniPath, String.class)).thenReturn(dniStringExpr);
        when(root.get("fechaHora")).thenReturn(fechaHoraPath);

        specCaptor.getValue().toPredicate(root, cq, cb);

        verify(cb).cast(dniPath, String.class);
        verify(cb).equal(dniPath, 35123456L);
        verify(cb).like(dniStringExpr, "35123456%", '!');
        verify(cb).greaterThanOrEqualTo(fechaHoraPath, LocalDateTime.of(2026, 11, 29, 12, 0, 0));
        verify(cb, never()).lessThan(any(Expression.class), any(LocalDateTime.class));
        verify(root, never()).get("estado");
    }

    @Test
    @DisplayName("Escapa comodines LIKE, colapsa espacios y acota page/size en búsqueda por nombre")
    @SuppressWarnings({"unchecked", "rawtypes"})
    void buscarTurnosSecretaria_NombreConComodinesYEspacios_EscapaYNormaliza() {
        when(turnoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(Page.empty());

        turnoService.buscarTurnosSecretaria(
                "  Ana   %_!Pérez  ", AlcanceBusquedaTurno.TODOS, EstadoTurno.CONFIRMADO, null, null, -3, 999);

        ArgumentCaptor<Specification<Turno>> specCaptor = ArgumentCaptor.forClass(Specification.class);
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(turnoRepository).findAll(specCaptor.capture(), pageableCaptor.capture());

        assertEquals(0, pageableCaptor.getValue().getPageNumber());
        assertEquals(50, pageableCaptor.getValue().getPageSize());
        assertEquals(Sort.Direction.DESC, pageableCaptor.getValue().getSort().getOrderFor("fechaHora").getDirection());

        Root<Turno> root = mock(Root.class);
        CriteriaQuery<?> cq = mock(CriteriaQuery.class);
        CriteriaBuilder cb = mock(CriteriaBuilder.class);
        Join pacienteJoin = mock(Join.class);
        Path nombrePath = mock(Path.class);
        Path apellidoPath = mock(Path.class);
        Path estadoPath = mock(Path.class);
        Expression lowerExpr = mock(Expression.class);
        Expression concatExpr = mock(Expression.class);

        when(root.join("paciente", JoinType.INNER)).thenReturn(pacienteJoin);
        when(pacienteJoin.get("nombre")).thenReturn(nombrePath);
        when(pacienteJoin.get("apellido")).thenReturn(apellidoPath);
        when(root.get("estado")).thenReturn(estadoPath);
        when(cb.concat(any(Expression.class), anyString())).thenReturn(concatExpr);
        when(cb.concat(any(Expression.class), any(Expression.class))).thenReturn(concatExpr);
        when(cb.lower(any(Expression.class))).thenReturn(lowerExpr);

        specCaptor.getValue().toPredicate(root, cq, cb);

        verify(cb, times(4)).like(lowerExpr, "%ana !%!_!!pérez%", '!');
        verify(cb).equal(estadoPath, EstadoTurno.CONFIRMADO);
        verify(cb, never()).greaterThanOrEqualTo(any(Expression.class), any(LocalDateTime.class));
        verify(cb, never()).lessThan(any(Expression.class), any(LocalDateTime.class));
    }

    @Test
    @DisplayName("Rechaza consultas nulas, vacías, menores a 2 caracteres, mayores a 100 o solo puntuación")
    void buscarTurnosSecretaria_ConsultasInvalidas_LanzaIllegalArgument() {
        assertThrows(IllegalArgumentException.class, () ->
                turnoService.buscarTurnosSecretaria(null, AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));
        assertThrows(IllegalArgumentException.class, () ->
                turnoService.buscarTurnosSecretaria("   ", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));
        assertThrows(IllegalArgumentException.class, () ->
                turnoService.buscarTurnosSecretaria("a", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));
        assertThrows(IllegalArgumentException.class, () ->
                turnoService.buscarTurnosSecretaria("...", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));
        assertThrows(IllegalArgumentException.class, () ->
                turnoService.buscarTurnosSecretaria("1.", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));
        assertThrows(IllegalArgumentException.class, () ->
                turnoService.buscarTurnosSecretaria("a".repeat(101), AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));

        verifyNoInteractions(turnoRepository);
    }

    @Test
    @DisplayName("Rechaza rango de fechas invertido (fechaDesde > fechaHasta)")
    void buscarTurnosSecretaria_RangoFechasInvertido_LanzaIllegalArgument() {
        assertThrows(IllegalArgumentException.class, () ->
                turnoService.buscarTurnosSecretaria(
                        "Gómez",
                        AlcanceBusquedaTurno.TODOS,
                        null,
                        LocalDate.of(2026, 12, 10),
                        LocalDate.of(2026, 12, 1),
                        0,
                        20));

        verifyNoInteractions(turnoRepository);
    }

    @Test
    @DisplayName("Alcance PROXIMOS con fechaHasta pasada devuelve página vacía sin consultar BD")
    void buscarTurnosSecretaria_ProximosConFechaHastaPasada_RetornaVacioSinConsulta() {
        Page<TurnoBusquedaSecretariaDTO> resultado = turnoService.buscarTurnosSecretaria(
                "Gómez",
                AlcanceBusquedaTurno.PROXIMOS,
                null,
                LocalDate.of(2026, 11, 1),
                LocalDate.of(2026, 11, 20),
                0,
                20);

        assertTrue(resultado.isEmpty());
        verifyNoInteractions(turnoRepository);
    }

    @Test
    @DisplayName("Alcance PASADOS limita hastaExclusivo al instante actual de la clínica y ordena DESC")
    @SuppressWarnings({"unchecked", "rawtypes"})
    void buscarTurnosSecretaria_AlcancePasados_UsaRelojClinicaYOrdenDesc() {
        when(turnoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(Page.empty());

        turnoService.buscarTurnosSecretaria("Pérez", AlcanceBusquedaTurno.PASADOS, null, null, null, 0, 10);

        ArgumentCaptor<Specification<Turno>> specCaptor = ArgumentCaptor.forClass(Specification.class);
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(turnoRepository).findAll(specCaptor.capture(), pageableCaptor.capture());

        assertEquals(Sort.Direction.DESC, pageableCaptor.getValue().getSort().getOrderFor("fechaHora").getDirection());

        Root<Turno> root = mock(Root.class);
        CriteriaQuery<?> cq = mock(CriteriaQuery.class);
        CriteriaBuilder cb = mock(CriteriaBuilder.class);
        Join pacienteJoin = mock(Join.class);
        Path fechaHoraPath = mock(Path.class);
        Expression lowerExpr = mock(Expression.class);
        Expression concatExpr = mock(Expression.class);

        when(root.join("paciente", JoinType.INNER)).thenReturn(pacienteJoin);
        when(pacienteJoin.get("nombre")).thenReturn(mock(Path.class));
        when(pacienteJoin.get("apellido")).thenReturn(mock(Path.class));
        when(root.get("fechaHora")).thenReturn(fechaHoraPath);
        when(cb.concat(any(Expression.class), anyString())).thenReturn(concatExpr);
        when(cb.concat(any(Expression.class), any(Expression.class))).thenReturn(concatExpr);
        when(cb.lower(any(Expression.class))).thenReturn(lowerExpr);

        specCaptor.getValue().toPredicate(root, cq, cb);

        verify(cb).lessThan(fechaHoraPath, LocalDateTime.of(2026, 11, 29, 12, 0, 0));
        verify(cb, never()).greaterThanOrEqualTo(any(Expression.class), any(LocalDateTime.class));
    }

    @Test
    @DisplayName("obtenerProximoTurnoPorPaciente usa el reloj de la clínica y filtra solo CONFIRMADO/PENDIENTE futuros")
    void obtenerProximoTurnoPorPaciente_UsaRelojClinicaYEstadosActivos() {
        UUID pacienteId = UUID.randomUUID();
        Usuario usuarioPac = Usuario.builder().id(5L).email("pac@test.com").rol(Rol.PACIENTE).build();
        Paciente paciente = Paciente.builder().id(pacienteId).nombre("Ana").apellido("López").usuario(usuarioPac).build();
        Doctor doctor = Doctor.builder().id(UUID.randomUUID()).nombre("Gregory").apellido("House").build();
        Especialidad esp = Especialidad.builder().id(1L).nombre("Clínica").build();
        Turno turno = Turno.builder()
                .id(UUID.randomUUID())
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(esp)
                .fechaHora(LocalDateTime.of(2026, 11, 29, 12, 30, 0))
                .estado(EstadoTurno.CONFIRMADO)
                .build();

        when(pacienteService.obtenerPorId(pacienteId)).thenReturn(paciente);
        when(securityUtils.obtenerEmailUsuarioAutenticado()).thenReturn("pac@test.com");
        when(turnoRepository.findFirstByPacienteIdAndEstadoInAndFechaHoraAfterOrderByFechaHoraAsc(
                eq(pacienteId),
                eq(List.of(EstadoTurno.CONFIRMADO, EstadoTurno.PENDIENTE)),
                eq(LocalDateTime.of(2026, 11, 29, 12, 0, 0))))
                .thenReturn(java.util.Optional.of(turno));

        var resultado = turnoService.obtenerProximoTurnoPorPaciente(pacienteId);

        assertTrue(resultado.isPresent());
        assertEquals(turno.getId(), resultado.get().getId());
    }

    private Turno crearTurnoConMenorYTutor() {
        Usuario usuarioTutor = Usuario.builder()
                .id(10L)
                .email("tutor@test.com")
                .rol(Rol.PACIENTE)
                .build();

        Paciente tutor = Paciente.builder()
                .id(UUID.randomUUID())
                .nombre("Laura")
                .apellido("Gómez")
                .telefono("1155556666")
                .usuario(usuarioTutor)
                .build();

        Paciente menor = Paciente.builder()
                .id(UUID.randomUUID())
                .nombre("Mateo")
                .apellido("Gómez")
                .dni(null)
                .telefono(null)
                .email(null)
                .tutor(tutor)
                .build();

        Doctor doctor = Doctor.builder()
                .id(UUID.randomUUID())
                .nombre("Gregory")
                .apellido("House")
                .build();

        Especialidad especialidad = Especialidad.builder()
                .id(1L)
                .nombre("Pediatría")
                .build();

        return Turno.builder()
                .id(UUID.randomUUID())
                .paciente(menor)
                .doctor(doctor)
                .especialidad(especialidad)
                .fechaHora(LocalDateTime.of(2026, 12, 2, 10, 30))
                .estado(EstadoTurno.CONFIRMADO)
                .tieneObraSocial(true)
                .obraSocial("OSDE")
                .motivoConsulta("Control anual")
                .build();
    }
}
