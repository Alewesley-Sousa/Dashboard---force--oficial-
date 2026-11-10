import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularDisponibilidade,
  derivarTipoPosse,
  classificarDias,
  diasDesde,
  parsearPosicao,
  juntarPosicao,
  extrairNumeroCodigo,
  formatarCodigo,
  proximoCodigoDe,
  classificarSulco,
  dataFabricacaoDot,
  idadeDotEmAnos,
  SULCO_CRITICO_MM,
  SULCO_ATENCAO_MM,
  CLASSES,
  LEGENDAS,
  ORDEM_CLASSE,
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

test('formatarCodigo: completa com zeros até 4 dígitos', () => {
  assert.equal(formatarCodigo('VP', 7), 'VP0007');
  assert.equal(formatarCodigo('SAP', 1234), 'SAP1234');
  assert.equal(formatarCodigo('P', 10000), 'P10000');
});

test('extrairNumeroCodigo: só aceita <prefixo><dígitos>', () => {
  assert.equal(extrairNumeroCodigo('VP0042', 'VP'), 42);
  assert.equal(extrairNumeroCodigo('vp0042', 'VP'), 42);
  assert.equal(extrairNumeroCodigo('VT0042', 'VP'), null);
  assert.equal(extrairNumeroCodigo('VP00A2', 'VP'), null);
  assert.equal(extrairNumeroCodigo('PNEU1', 'P'), null);
});

test('proximoCodigoDe: começa em 0001 quando não há códigos', () => {
  assert.equal(proximoCodigoDe([], 'VP'), 'VP0001');
  assert.equal(proximoCodigoDe([null, undefined, 'lixo'], 'VP'), 'VP0001');
});

test('proximoCodigoDe: usa o maior número, não a ordem alfabética', () => {
  // Em ordem de texto, 'VP9999' vem depois de 'VP10000' e o gerador repetiria 10000.
  assert.equal(proximoCodigoDe(['VP9999', 'VP10000'], 'VP'), 'VP10001');
  assert.equal(proximoCodigoDe(['VP0002', 'VP0010', 'VP0003'], 'VP'), 'VP0011');
});

test('proximoCodigoDe: ignora outros prefixos e códigos fora do padrão', () => {
  assert.equal(proximoCodigoDe(['VT0500', 'VP0003', 'VPX'], 'VP'), 'VP0004');
  assert.equal(proximoCodigoDe(['PNEU9', 'P0007'], 'P'), 'P0008');
});

test('classificarSulco: limites de 3 mm (crítico) e 5 mm (atenção)', () => {
  assert.equal(SULCO_CRITICO_MM, 3);
  assert.equal(SULCO_ATENCAO_MM, 5);
  assert.equal(classificarSulco(2.9), 'critico');
  assert.equal(classificarSulco(3), 'atencao');
  assert.equal(classificarSulco(4.9), 'atencao');
  assert.equal(classificarSulco(5), 'bom');
  assert.equal(classificarSulco(12), 'bom');
});

test('dataFabricacaoDot: lê "WWYY" e rejeita formatos inválidos', () => {
  const d = dataFabricacaoDot('2318');
  assert.ok(d);
  assert.equal(d.getFullYear(), 2018);
  assert.equal(dataFabricacaoDot('23'), null);
  assert.equal(dataFabricacaoDot('0018'), null);
  assert.equal(dataFabricacaoDot('5418'), null);
  assert.equal(dataFabricacaoDot('abcd'), null);
  assert.equal(dataFabricacaoDot(null), null);
});

test('idadeDotEmAnos: calcula a idade a partir do DOT', () => {
  const anos = idadeDotEmAnos('2318', new Date(2026, 0, 1));
  assert.ok(anos !== null && anos > 7.5 && anos < 7.7);
  assert.equal(idadeDotEmAnos('xx', new Date(2026, 0, 1)), null);
});

test('classes: toda classe tem legenda e ordem de gravidade única', () => {
  for (const c of CLASSES) assert.ok(LEGENDAS[c]);
  const ordens = CLASSES.map((c) => ORDEM_CLASSE[c]);
  assert.equal(new Set(ordens).size, CLASSES.length);
  assert.ok(ORDEM_CLASSE.D < ORDEM_CLASSE.C && ORDEM_CLASSE.C < ORDEM_CLASSE.A);
});
