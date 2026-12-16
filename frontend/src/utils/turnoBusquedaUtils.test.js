import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanTurnoSearchParams,
  extractFechaTurnoISO,
  resolveAgendaDateFromState,
} from './turnoBusquedaUtils.js';

test('cleanTurnoSearchParams removes empty, null, and undefined entries while keeping 0 and valid values', () => {
  const cleaned = cleanTurnoSearchParams({
    q: 'Quinteros',
    alcance: 'PROXIMOS',
    estado: '',
    fechaDesde: null,
    fechaHasta: undefined,
    page: 0,
    size: 20,
  });

  assert.deepEqual(cleaned, {
    q: 'Quinteros',
    alcance: 'PROXIMOS',
    page: 0,
    size: 20,
  });
  assert.deepEqual(cleanTurnoSearchParams(null), {});
  assert.deepEqual(cleanTurnoSearchParams(undefined), {});
});

test('extractFechaTurnoISO extracts YYYY-MM-DD from ISO datetime strings and falls back when invalid', () => {
  assert.equal(extractFechaTurnoISO('2026-12-20T14:30:00', '2026-12-16'), '2026-12-20');
  assert.equal(extractFechaTurnoISO('2026-12-20', '2026-12-16'), '2026-12-20');
  assert.equal(extractFechaTurnoISO('', '2026-12-16'), '2026-12-16');
  assert.equal(extractFechaTurnoISO(null, '2026-12-16'), '2026-12-16');
  assert.equal(extractFechaTurnoISO('not-a-date', '2026-12-16'), '2026-12-16');
});

test('resolveAgendaDateFromState returns valid YYYY-MM-DD from location state and ignores malformed dates', () => {
  assert.equal(
    resolveAgendaDateFromState({ fecha: '2026-12-25' }, '2026-12-16'),
    '2026-12-25'
  );
  assert.equal(
    resolveAgendaDateFromState({ fecha: ' 2026-12-25 ' }, '2026-12-16'),
    '2026-12-25'
  );
  assert.equal(
    resolveAgendaDateFromState({ fecha: '2026-13-45' }, '2026-12-16'),
    '2026-12-16'
  );
  assert.equal(
    resolveAgendaDateFromState({ fecha: '25/12/2026' }, '2026-12-16'),
    '2026-12-16'
  );
  assert.equal(resolveAgendaDateFromState(null, '2026-12-16'), '2026-12-16');
  assert.equal(resolveAgendaDateFromState({}, '2026-12-16'), '2026-12-16');
});
