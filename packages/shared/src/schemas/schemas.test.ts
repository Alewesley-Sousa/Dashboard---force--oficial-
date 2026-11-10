import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  textoOpcional,
  inteiroOpcional,
  classeOpcional,
  booleanoOpcional,
  AtivoCreateSchema,
  AtivoUpdateSchema,
  EventoCreateSchema,
} from '../index.js';

test('textoOpcional: vazio, null e undefined viram "-"; o resto é aparado', () => {
  assert.equal(textoOpcional.parse(''), '-');
  assert.equal(textoOpcional.parse(null), '-');
  assert.equal(textoOpcional.parse(undefined), '-');
  assert.equal(textoOpcional.parse('  x  '), 'x');
});

test('inteiroOpcional: aceita número vindo do Excel e trunca', () => {
  assert.equal(inteiroOpcional.parse('2022.0'), 2022);
  assert.equal(inteiroOpcional.parse(2020), 2020);
  assert.equal(inteiroOpcional.parse('2.7'), 2);
  assert.equal(inteiroOpcional.parse('-'), null);
  assert.equal(inteiroOpcional.parse('abc'), null);
  assert.equal(inteiroOpcional.parse(null), null);
});

test('classeOpcional: normaliza e cai em ND quando inválida', () => {
  assert.equal(classeOpcional.parse('b'), 'B');
  assert.equal(classeOpcional.parse('n/d'), 'ND');
  assert.equal(classeOpcional.parse('X'), 'ND');
  assert.equal(classeOpcional.parse(null), 'ND');
});

test('booleanoOpcional: sim/não, vazio e valor desconhecido usam o padrão', () => {
  const padraoTrue = booleanoOpcional(true);
  assert.equal(padraoTrue.parse('Sim'), true);
  assert.equal(padraoTrue.parse('não'), false);
  assert.equal(padraoTrue.parse(''), true);
  assert.equal(padraoTrue.parse('talvez'), true);
  assert.equal(booleanoOpcional(false).parse(''), false);
  assert.equal(padraoTrue.parse(0), false);
});

test('AtivoCreateSchema: aplica os padrões de classe e disponivel', () => {
  const r = AtivoCreateSchema.parse({ tipo_posse: 'proprio', contrato: 'SPS', tipo: 'VP' });
  assert.equal(r.classe, 'ND');
  assert.equal(r.disponivel, true);
});

test('AtivoCreateSchema: rejeita contrato vazio e ano fora do intervalo', () => {
  const vazio = AtivoCreateSchema.safeParse({ tipo_posse: 'proprio', contrato: '', tipo: 'VP' });
  assert.equal(vazio.success, false);
  const ano = AtivoCreateSchema.safeParse({
    tipo_posse: 'proprio',
    contrato: 'SPS',
    tipo: 'VP',
    ano: 1800,
  });
  assert.equal(ano.success, false);
});

// Guarda contra uma regressão silenciosa: no PATCH, campos não enviados NÃO
// podem receber o default (senão um PATCH { placa } zeraria classe e
// disponivel). Vale para o zod 3 do shared. Se o zod for atualizado, este
// teste precisa continuar passando.
test('AtivoUpdateSchema: PATCH parcial não aplica defaults', () => {
  assert.deepEqual(AtivoUpdateSchema.parse({ placa: 'ABC1D23' }), { placa: 'ABC1D23' });
});

test('AtivoUpdateSchema: tipo_posse é imutável (ignorado no PATCH)', () => {
  const r = AtivoUpdateSchema.parse({ tipo_posse: 'terceirizado', placa: 'X' });
  assert.equal('tipo_posse' in r, false);
});

const eventoBase = { data_evento: '2026-11-10', tipo: 'Manutenção', descricao: 'Troca de óleo' };

test('EventoCreateSchema: exige ativo ou sub_ativo', () => {
  assert.equal(EventoCreateSchema.safeParse(eventoBase).success, false);
  assert.equal(EventoCreateSchema.safeParse({ ...eventoBase, ativo: 'VP0001' }).success, true);
  assert.equal(EventoCreateSchema.safeParse({ ...eventoBase, sub_ativo: 'SA0001' }).success, true);
});

// A documentação diz "ativo OU sub-ativo", mas hoje o schema aceita os dois.
// Marcado como todo: vira falha real quando a regra for implementada.
test(
  'EventoCreateSchema: rejeita ativo e sub_ativo ao mesmo tempo',
  { todo: 'regra documentada, ainda não imposta' },
  () => {
    const r = EventoCreateSchema.safeParse({ ...eventoBase, ativo: 'VP0001', sub_ativo: 'SA0001' });
    assert.equal(r.success, false);
  },
);
