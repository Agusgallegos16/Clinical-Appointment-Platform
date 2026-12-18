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
import jakarta.persistence.criteria.Root;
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
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TurnoServiceBusquedaDoctorTest {

    private static final ZoneId CLINIC_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");
    private static final Clock FIXED_CLOCK = Clock.fixed(
            Instant.parse("2026-11-29T15:00:00Z"),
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
    @DisplayName("buscarTurnosDoctor resuelve el doctor desde JWT y agrega predicado doctor.id")
    @SuppressWarnings({"unchecked", "rawtypes"})
    void buscarTurnosDoctor_ResuelveDoctorDesdeJwtYAgregaPredicadoDoctorId() {
        UUID doctorId = UUID.randomUUID();
        Doctor doctor = Doctor.builder().id(doctorId).nombre("Elena").apellido("Méndez").build();
        Paciente paciente = Paciente.builder()
                .id(UUID.randomUUID())
                .nombre("Carlos")
                .apellido("Quinteros")
                .dni(41888999L)
                .telefono("1144445555")
                .build();
        Especialidad esp = Especialidad.builder().id(1L).nombre("Clínica").build();
        Turno turno = Turno.builder()
                .id(UUID.randomUUID())
                .paciente(paciente)
                .doctor(doctor)
                .especialidad(esp)
                .fechaHora(LocalDateTime.of(2026, 12, 2, 10, 0))
                .estado(EstadoTurno.CONFIRMADO)
                .build();

        when(securityUtils.obtenerEmailUsuarioAutenticado()).thenReturn("elena@clinica.com");
        when(doctorService.obtenerPorUsuarioEmail("elena@clinica.com")).thenReturn(doctor);
        when(turnoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(turno)));

        Page<TurnoBusquedaSecretariaDTO> resultado = turnoService.buscarTurnosDoctor(
                "Quinteros", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20);

        assertEquals(1, resultado.getTotalElements());
        assertEquals(doctorId, resultado.getContent().get(0).getDoctorId());

        ArgumentCaptor<Specification<Turno>> specCaptor = ArgumentCaptor.forClass(Specification.class);
        verify(turnoRepository).findAll(specCaptor.capture(), any(Pageable.class));

        Root<Turno> root = mock(Root.class);
        CriteriaQuery<?> cq = mock(CriteriaQuery.class);
        CriteriaBuilder cb = mock(CriteriaBuilder.class);
        Join pacienteJoin = mock(Join.class);
        Path doctorPath = mock(Path.class);
        Path doctorIdPath = mock(Path.class);
        Path fechaHoraPath = mock(Path.class);
        Expression lowerExpr = mock(Expression.class);
        Expression concatExpr = mock(Expression.class);

        when(root.join("paciente", JoinType.INNER)).thenReturn(pacienteJoin);
        when(pacienteJoin.get("nombre")).thenReturn(mock(Path.class));
        when(pacienteJoin.get("apellido")).thenReturn(mock(Path.class));
        when(root.get("doctor")).thenReturn(doctorPath);
        when(doctorPath.get("id")).thenReturn(doctorIdPath);
        when(root.get("fechaHora")).thenReturn(fechaHoraPath);
        when(cb.concat(any(Expression.class), anyString())).thenReturn(concatExpr);
        when(cb.concat(any(Expression.class), any(Expression.class))).thenReturn(concatExpr);
        when(cb.lower(any(Expression.class))).thenReturn(lowerExpr);

        specCaptor.getValue().toPredicate(root, cq, cb);

        verify(cb).equal(doctorIdPath, doctorId);
    }

    @Test
    @DisplayName("buscarTurnosDoctor rechaza con AccessDeniedException si no hay email autenticado o doctor sin ID")
    void buscarTurnosDoctor_SinEmailODoctorSinId_LanzaAccessDeniedSinConsultarRepo() {
        when(securityUtils.obtenerEmailUsuarioAutenticado()).thenReturn(null);
        assertThrows(AccessDeniedException.class, () ->
                turnoService.buscarTurnosDoctor("Quinteros", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));

        when(securityUtils.obtenerEmailUsuarioAutenticado()).thenReturn("   ");
        assertThrows(AccessDeniedException.class, () ->
                turnoService.buscarTurnosDoctor("Quinteros", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));

        when(securityUtils.obtenerEmailUsuarioAutenticado()).thenReturn("sinid@clinica.com");
        when(doctorService.obtenerPorUsuarioEmail("sinid@clinica.com"))
                .thenReturn(Doctor.builder().id(null).nombre("Sin").apellido("Id").build());
        assertThrows(AccessDeniedException.class, () ->
                turnoService.buscarTurnosDoctor("Quinteros", AlcanceBusquedaTurno.PROXIMOS, null, null, null, 0, 20));

        verifyNoInteractions(turnoRepository);
    }

    @Test
    @DisplayName("buscarTurnosSecretaria mantiene comportamiento sin filtro de doctor")
    @SuppressWarnings({"unchecked", "rawtypes"})
    void buscarTurnosSecretaria_NoAgregaPredicadoDoctor() {
        when(turnoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(Page.empty());

        turnoService.buscarTurnosSecretaria("Quinteros", AlcanceBusquedaTurno.TODOS, null, null, null, 0, 20);

        ArgumentCaptor<Specification<Turno>> specCaptor = ArgumentCaptor.forClass(Specification.class);
        verify(turnoRepository).findAll(specCaptor.capture(), any(Pageable.class));

        Root<Turno> root = mock(Root.class);
        CriteriaQuery<?> cq = mock(CriteriaQuery.class);
        CriteriaBuilder cb = mock(CriteriaBuilder.class);
        Join pacienteJoin = mock(Join.class);
        Expression lowerExpr = mock(Expression.class);
        Expression concatExpr = mock(Expression.class);

        when(root.join("paciente", JoinType.INNER)).thenReturn(pacienteJoin);
        when(pacienteJoin.get("nombre")).thenReturn(mock(Path.class));
        when(pacienteJoin.get("apellido")).thenReturn(mock(Path.class));
        when(cb.concat(any(Expression.class), anyString())).thenReturn(concatExpr);
        when(cb.concat(any(Expression.class), any(Expression.class))).thenReturn(concatExpr);
        when(cb.lower(any(Expression.class))).thenReturn(lowerExpr);

        specCaptor.getValue().toPredicate(root, cq, cb);

        verify(root, never()).get("doctor");
        verifyNoInteractions(securityUtils, doctorService);
    }
}
