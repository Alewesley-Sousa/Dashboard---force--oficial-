import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularDisponibilidade,
  derivarTipoPosse,
  classificarDias,
  diasDesde,
  parsearPosicao,
  juntarPosicao,
} from '../index.js';

test('calcularDisponibilidade: ND fica fora do total e do percentual', () => {
  const r = calcularDisponibilidade(8, 2, 3);
  assert.equal(r.total, 10);
  assert.equal(r.percentual, 80);
  assert.equal(r.nd, 3);
  assert.equal(r.semIndisponiveis, false);
});

test('calcularDisponibilidade: sem ativos não divide por zero', () => {
  const r = calcularDisponibilidade(0, 0, 5);
  assert.equal(r.total, 0);
  assert.equal(r.percentual, 0);
  assert.equal(r.semIndisponiveis, true);
});

test('calcularDisponibilidade: arredonda o percentual', () => {
  assert.equal(calcularDisponibilidade(1, 2, 0).percentual, 33);
  assert.equal(calcularDisponibilidade(2, 1, 0).percentual, 67);
});

test('derivarTipoPosse: VP é próprio, VT é terceirizado, o resto é null', () => {
  assert.equal(derivarTipoPosse('VP0001'), 'proprio');
  assert.equal(derivarTipoPosse('VT0002'), 'terceirizado');
  assert.equal(derivarTipoPosse('XX0003'), null);
});

test('classificarDias: limites de 60 e 180 dias', () => {
  assert.equal(classificarDias(0), '');
  assert.equal(classificarDias(59), '');
  assert.equal(classificarDias(60), 'medio');
  assert.equal(classificarDias(179), 'medio');
  assert.equal(classificarDias(180), 'grave');
});

test('diasDesde: usa o "hoje" recebido e arredonda para baixo', () => {
  const hoje = new Date('2026-11-10T12:00:00Z');
  assert.equal(diasDesde('2026-11-01', hoje), 9);
  assert.equal(diasDesde('2026-11-10', hoje), 0);
});

test('parsearPosicao: "EIXO N - lado" normaliza o lado', () => {
  assert.deepEqual(parsearPosicao('EIXO 2 - esq. externo'), {
    eixo: 'EIXO 2',
    lado: 'esquerdo externo',
  });
  assert.deepEqual(parsearPosicao('eixo 1 – dir'), { eixo: 'EIXO 1', lado: 'direito' });
});

test('parsearPosicao: "Lado X (Y)", estepe, vazio e texto livre', () => {
  assert.deepEqual(parsearPosicao('Lado motorista (dianteiro)'), {
    eixo: 'dianteiro',
    lado: 'motorista',
  });
  assert.deepEqual(parsearPosicao('Estepe'), { eixo: 'Estepe', lado: null });
  assert.deepEqual(parsearPosicao(''), { eixo: null, lado: null });
  assert.deepEqual(parsearPosicao(null), { eixo: null, lado: null });
  assert.deepEqual(parsearPosicao('qualquer coisa'), { eixo: 'qualquer coisa', lado: null });
});

test('juntarPosicao: junta, ou devolve só o que existir', () => {
  assert.equal(juntarPosicao('EIXO 1', 'direito'), 'EIXO 1 - direito');
  assert.equal(juntarPosicao('Estepe', null), 'Estepe');
  assert.equal(juntarPosicao(null, 'esquerdo'), 'esquerdo');
  assert.equal(juntarPosicao(null, null), null);
});

test('parsearPosicao e juntarPosicao são inversas para "EIXO N - lado"', () => {
  const { eixo, lado } = parsearPosicao('EIXO 3 - direito interno');
  assert.equal(juntarPosicao(eixo, lado), 'EIXO 3 - direito interno');
});
