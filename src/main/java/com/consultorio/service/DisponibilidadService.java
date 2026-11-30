package com.consultorio.service;

import com.consultorio.domain.SlotHorario;
import com.consultorio.dto.ProximoTurnoDisponibleDTO;
import com.consultorio.dto.SlotDisponibilidadDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class DisponibilidadService {

    private static final ZoneId DEFAULT_CLINIC_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");

    private final DoctorService doctorService;
    private final TurnoService turnoService;
    private final Clock clock;

    public DisponibilidadService(DoctorService doctorService, TurnoService turnoService) {
        this(doctorService, turnoService, Clock.system(DEFAULT_CLINIC_ZONE));
    }

    @Autowired
    public DisponibilidadService(DoctorService doctorService, TurnoService turnoService, Clock clock) {
        this.doctorService = doctorService;
        this.turnoService = turnoService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<SlotDisponibilidadDTO> obtenerHorariosDisponibles(UUID doctorId, LocalDate fecha) {
        return obtenerHorariosDisponibles(doctorId, fecha, null);
    }

    @Transactional(readOnly = true)
    public List<SlotDisponibilidadDTO> obtenerHorariosDisponibles(UUID doctorId, LocalDate fecha, Long especialidadId) {
        if (!doctorService.estaDisponibleParaTurnos(doctorId)) {
            return Collections.emptyList();
        }

        LocalDateTime ahora = LocalDateTime.now(clock);
        if (fecha == null || fecha.isBefore(ahora.toLocalDate())) {
            return Collections.emptyList();
        }

        List<LocalDateTime[]> rangosOcupados = turnoService.obtenerRangosOcupadosDoctor(doctorId, fecha);

        List<SlotHorario> slotsDoctor = doctorService.obtenerSlotsDoctorPorFecha(doctorId, fecha);

        List<SlotHorario> slotsFiltrados = slotsDoctor.stream()
                .filter(s -> esSlotCompatibleConEspecialidad(s, especialidadId))
                .sorted(Comparator.comparing(SlotHorario::getHoraInicio)
                        .thenComparing(SlotHorario::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .collect(Collectors.toList());

        Set<LocalTime> horasAgregadas = new java.util.HashSet<>();
        List<SlotDisponibilidadDTO> resultado = new ArrayList<>();
        for (SlotHorario s : slotsFiltrados) {
            LocalDateTime fechaHoraSlotInicio = LocalDateTime.of(fecha, s.getHoraInicio());
            LocalDateTime fechaHoraSlotFin = calcularFinSlot(fecha, s);
            boolean disponible = fechaHoraSlotInicio.isAfter(ahora)
                    && !seSuperponeConOcupados(fechaHoraSlotInicio, fechaHoraSlotFin, rangosOcupados)
                    && horasAgregadas.add(s.getHoraInicio());
            if (disponible) {
                resultado.add(SlotDisponibilidadDTO.builder()
                        .id(s.getId())
                        .hora(s.getHoraInicio())
                        .disponible(true)
                        .especialidadId(s.getEspecialidad() != null ? s.getEspecialidad().getId() : null)
                        .especialidadNombre(s.getEspecialidad() != null ? s.getEspecialidad().getNombre() : null)
                        .build());
            }
        }

        return resultado;
    }

    @Transactional(readOnly = true)
    public Optional<ProximoTurnoDisponibleDTO> obtenerProximoHorarioDisponible(UUID doctorId, Long especialidadId) {
        return obtenerProximoHorarioDisponible(doctorId, especialidadId, null);
    }

    @Transactional(readOnly = true)
    public Optional<ProximoTurnoDisponibleDTO> obtenerProximoHorarioDisponible(
            UUID doctorId, Long especialidadId, LocalDate desdeFechaOpcional) {
        if (!doctorService.estaDisponibleParaTurnos(doctorId)) {
            return Optional.empty();
        }

        LocalDateTime ahora = LocalDateTime.now(clock);
        LocalDate hoy = ahora.toLocalDate();
        LocalDate fechaInicioBusqueda = (desdeFechaOpcional != null && desdeFechaOpcional.isAfter(hoy))
                ? desdeFechaOpcional
                : hoy;

        List<SlotHorario> slotsCandidatos = doctorService.obtenerSlotsDoctorDesdeOrdenados(doctorId, fechaInicioBusqueda);
        if (slotsCandidatos.isEmpty()) {
            return Optional.empty();
        }

        LocalDateTime inicioRangoOcupados = fechaInicioBusqueda.atStartOfDay();
        List<LocalDateTime[]> rangosOcupados = turnoService.obtenerRangosOcupadosDoctorDesde(
                doctorId, inicioRangoOcupados);

        return slotsCandidatos.stream()
                .filter(slot -> esSlotCompatibleConEspecialidad(slot, especialidadId))
                .filter(slot -> {
                    LocalDateTime slotInicio = LocalDateTime.of(slot.getFecha(), slot.getHoraInicio());
                    LocalDateTime slotFin = calcularFinSlot(slot.getFecha(), slot);
                    return slotInicio.isAfter(ahora) && !seSuperponeConOcupados(slotInicio, slotFin, rangosOcupados);
                })
                .findFirst()
                .map(this::mapearProximoTurnoDTO);
    }

    private LocalDateTime calcularFinSlot(LocalDate fecha, SlotHorario slot) {
        if (slot.getHoraFin() != null && slot.getHoraFin().isAfter(slot.getHoraInicio())) {
            return LocalDateTime.of(fecha, slot.getHoraFin());
        }
        int duracion = slot.getDuracionMinutos() > 0 ? slot.getDuracionMinutos() : 30;
        return LocalDateTime.of(fecha, slot.getHoraInicio()).plusMinutes(duracion);
    }

    private boolean seSuperponeConOcupados(LocalDateTime inicio, LocalDateTime fin, List<LocalDateTime[]> rangosOcupados) {
        if (rangosOcupados == null || rangosOcupados.isEmpty()) {
            return false;
        }
        for (LocalDateTime[] rango : rangosOcupados) {
            if (rango != null && rango.length >= 2 && rango[0] != null && rango[1] != null) {
                if (inicio.isBefore(rango[1]) && rango[0].isBefore(fin)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean esSlotCompatibleConEspecialidad(SlotHorario slot, Long especialidadId) {
        return especialidadId == null
                || slot.getEspecialidad() == null
                || slot.getEspecialidad().getId().equals(especialidadId);
    }

    private ProximoTurnoDisponibleDTO mapearProximoTurnoDTO(SlotHorario slot) {
        return ProximoTurnoDisponibleDTO.builder()
                .slotId(slot.getId())
                .fecha(slot.getFecha())
                .hora(slot.getHoraInicio())
                .especialidadId(slot.getEspecialidad() != null ? slot.getEspecialidad().getId() : null)
                .especialidadNombre(slot.getEspecialidad() != null ? slot.getEspecialidad().getNombre() : null)
                .build();
    }
}
