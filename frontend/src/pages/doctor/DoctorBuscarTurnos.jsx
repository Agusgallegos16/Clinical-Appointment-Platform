import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { turnoService } from '../../api/turnoService';
import BuscarTurnosView from '../../components/turnos/BuscarTurnosView';
import { extractFechaTurnoISO } from '../../utils/turnoBusquedaUtils';

const DoctorBuscarTurnos = () => {
  const navigate = useNavigate();

  const handleVerEnAgenda = useCallback(
    (turno) => {
      const fechaTurno = extractFechaTurnoISO(
        turno.fechaHora,
        dayjs().format('YYYY-MM-DD')
      );
      navigate('/doctor/agenda', {
        state: {
          fecha: fechaTurno,
        },
      });
    },
    [navigate]
  );

  return (
    <BuscarTurnosView
      buscarFn={turnoService.buscarDoctor}
      showDoctorName={false}
      onVerEnAgenda={handleVerEnAgenda}
      title="Buscar Turnos por Paciente"
      subtitle="Consultá rápidamente tus turnos próximos o históricos buscando por nombre, apellido o DNI."
      emptyProximosText="No hay turnos próximos con esos criterios. Podés revisar tu historial completo o ir a tu agenda."
      emptyAgendaPath="/doctor/agenda"
      emptyAgendaLabel="Ir a mi Agenda"
    />
  );
};

export default DoctorBuscarTurnos;
