import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { turnoService } from '../../api/turnoService';
import BuscarTurnosView from '../../components/turnos/BuscarTurnosView';
import { extractFechaTurnoISO } from '../../utils/turnoBusquedaUtils';

const SecretariaBuscarTurnos = () => {
  const navigate = useNavigate();

  const handleVerEnAgenda = useCallback(
    (turno) => {
      const fechaTurno = extractFechaTurnoISO(
        turno.fechaHora,
        dayjs().format('YYYY-MM-DD')
      );
      navigate('/secretaria/agenda', {
        state: {
          doctorId: turno.doctorId,
          fecha: fechaTurno,
        },
      });
    },
    [navigate]
  );

  return (
    <BuscarTurnosView
      buscarFn={turnoService.buscarSecretaria}
      showDoctorName={true}
      onVerEnAgenda={handleVerEnAgenda}
      title="Buscar Turnos por Paciente"
      subtitle="Consultá rápidamente turnos próximos o históricos buscando por nombre, apellido o DNI."
      emptyProximosText="No hay turnos próximos con esos criterios. Podés revisar el historial completo o agendar uno nuevo."
      emptyAgendaPath="/secretaria/agenda"
      emptyAgendaLabel="Ir a Agenda Médica"
    />
  );
};

export default SecretariaBuscarTurnos;
