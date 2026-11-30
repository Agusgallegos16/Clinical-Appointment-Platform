import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENDA_FILTERS,
  buildDoctorCalendarEvents,
  computeCalendarTimeBounds,
  normalizeDateString,
  normalizeTimeString,
} from './doctorAgendaEvents.js';

test('normalizes string and Jackson array date/time values', () => {
  assert.equal(normalizeDateString('2026-12-08'), '2026-12-08');
  assert.equal(normalizeDateString([2026, 12, 8]), '2026-12-08');
  assert.equal(normalizeTimeString('9:5:00'), '09:05');
  assert.equal(normalizeTimeString([14, 30]), '14:30');
});

test('infers appointment duration from matching slot, falls back to 30m, and hides occupied free slots', () => {
  const turnos = [
    {
      id: 't-1',
      pacienteNombre: 'Ana López',
      fechaHora: '2026-12-08T09:00:00',
      estado: 'CONFIRMADO',
      especialidadNombre: 'Cardiología',
    },
    {
      id: 't-2',
      pacienteNombre: 'Luis Pérez',
      fechaHora: '2026-12-08T11:00:00',
      estado: 'PENDIENTE',
    },
    {
      id: 't-3',
      pacienteNombre: 'Ignorado Cancelado',
      fechaHora: '2026-12-08T10:00:00',
      estado: 'CANCELADO',
    },
  ];

  const slots = [
    {
      id: 101,
      fecha: '2026-12-08',
      horaInicio: '09:00:00',
      horaFin: '09:45:00',
      duracionMinutos: 45,
      especialidadNombre: 'Cardiología',
    },
    {
      id: 102,
      fecha: '2026-12-08',
      horaInicio: '10:00:00',
      horaFin: '10:30:00',
      duracionMinutos: 30,
      especialidadNombre: 'Clínica',
    },
  ];

  const { events, counts } = buildDoctorCalendarEvents({
    turnos,
    slots,
    filtro: AGENDA_FILTERS.TODOS,
    isDark: false,
  });

  assert.deepEqual(counts, { todos: 3, reservados: 2, libres: 1 });
  assert.equal(events.length, 3);

  const t1 = events.find((e) => e.id === 'turno-t-1');
  assert.equal(t1.start, '2026-12-08T09:00:00');
  assert.equal(t1.end, '2026-12-08T09:45:00');
  assert.equal(t1.extendedProps.duracionMinutos, 45);

  const t2 = events.find((e) => e.id === 'turno-t-2');
  assert.equal(t2.start, '2026-12-08T11:00:00');
  assert.equal(t2.end, '2026-12-08T11:30:00');
  assert.equal(t2.extendedProps.duracionMinutos, 30);

  // Slot 101 is occupied by t-1 so only Slot 102 (whose cancelled turno does not occupy it) appears as free
  const freeSlot = events.find((e) => e.id === 'slot-102');
  assert.ok(freeSlot);
  assert.equal(events.find((e) => e.id === 'slot-101'), undefined);
});

test('filters events by RESERVADOS and LIBRES while preserving total counts', () => {
  const turnos = [
    { id: 't-1', pacienteNombre: 'Ana', fechaHora: '2026-12-08T09:00:00', estado: 'CONFIRMADO' },
  ];
  const slots = [
    { id: 201, fecha: '2026-12-08', horaInicio: '10:00', horaFin: '10:30', duracionMinutos: 30 },
  ];

  const onlyReservados = buildDoctorCalendarEvents({
    turnos,
    slots,
    filtro: AGENDA_FILTERS.RESERVADOS,
  });
  assert.equal(onlyReservados.events.length, 1);
  assert.equal(onlyReservados.events[0].extendedProps.kind, 'TURNO');
  assert.deepEqual(onlyReservados.counts, { todos: 2, reservados: 1, libres: 1 });

  const onlyLibres = buildDoctorCalendarEvents({
    turnos,
    slots,
    filtro: AGENDA_FILTERS.LIBRES,
  });
  assert.equal(onlyLibres.events.length, 1);
  assert.equal(onlyLibres.events[0].extendedProps.kind, 'SLOT_LIBRE');
});

test('computeCalendarTimeBounds expands outside default 07:00-21:00 window when needed', () => {
  assert.deepEqual(computeCalendarTimeBounds([]), {
    slotMinTime: '07:00:00',
    slotMaxTime: '21:00:00',
  });

  assert.deepEqual(
    computeCalendarTimeBounds([
      { start: '2026-12-08T06:30:00', end: '2026-12-08T07:00:00' },
      { start: '2026-12-08T21:15:00', end: '2026-12-08T21:45:00' },
    ]),
    {
      slotMinTime: '06:00:00',
      slotMaxTime: '22:00:00',
    }
  );
});

test('prefers persisted turno.duracionMinutos and hides overlapping free slots', () => {
  const turnos = [
    {
      id: 't-45',
      pacienteNombre: 'Sofía Paz',
      fechaHora: '2026-12-08T09:00:00',
      duracionMinutos: 45,
      estado: 'CONFIRMADO',
    },
  ];
  const slots = [
    { id: 301, fecha: '2026-12-08', horaInicio: '09:30', horaFin: '10:00', duracionMinutos: 30 },
    { id: 302, fecha: '2026-12-08', horaInicio: '09:45', horaFin: '10:15', duracionMinutos: 30 },
  ];

  const { events, counts } = buildDoctorCalendarEvents({
    turnos,
    slots,
    filtro: AGENDA_FILTERS.TODOS,
  });

  const t = events.find((e) => e.id === 'turno-t-45');
  assert.equal(t.end, '2026-12-08T09:45:00');
  assert.equal(t.extendedProps.duracionMinutos, 45);
  assert.equal(events.find((e) => e.id === 'slot-301'), undefined);
  assert.ok(events.find((e) => e.id === 'slot-302'));
  assert.deepEqual(counts, { todos: 2, reservados: 1, libres: 1 });
});
