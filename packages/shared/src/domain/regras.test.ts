import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG_PADRAO,
  validarConfig,
  fraseConfere,
  classificarSulco,
  eventoEncerrado,
  avaliarRegra,
  validarRegra,
  descreverCondicao,
  type RegraAlerta,
} from '../index.js';

test('config: os padrões são válidos', () => {
  assert.deepEqual(validarConfig(CONFIG_PADRAO), {});
});

test('config: crítico precisa ser menor que atenção; DOT idem', () => {
  const e = validarConfig({ sulco_critico_mm: 6, sulco_atencao_mm: 5, dot_atencao_anos: 5, dot_vencido_anos: 5 });
  assert.ok(e.sulco_atencao_mm);
  assert.ok(e.dot_vencido_anos);
});

test('config: faixa, inteiro e fuso', () => {
  assert.ok(validarConfig({ lixeira_antiga_dias: 0 }).lixeira_antiga_dias);
  assert.ok(validarConfig({ lixeira_antiga_dias: 10.5 }).lixeira_antiga_dias);
  assert.ok(validarConfig({ backup_intervalo_horas: -1 }).backup_intervalo_horas);
  assert.deepEqual(validarConfig({ backup_intervalo_horas: 0 }), {});
  assert.ok(validarConfig({ fuso_horario: 'Marte/Olympus' }).fuso_horario);
  assert.ok(validarConfig({ sulco_critico_mm: '3' as unknown as number }).sulco_critico_mm);
});

test('config: frase de confirmação ignora caixa, acento e espaços', () => {
  assert.ok(fraseConfere('Confirmo e estou ciente das minhas alterações'));
  assert.ok(fraseConfere('  confirmo  e estou ciente das minhas alteracoes '));
  assert.ok(!fraseConfere('confirmo'));
  assert.ok(!fraseConfere(''));
  assert.ok(!fraseConfere(null));
});

test('sulco: usa os limites informados', () => {
  assert.equal(classificarSulco(4, { critico: 4, atencao: 6 }), 'atencao');
  assert.equal(classificarSulco(3.9, { critico: 4, atencao: 6 }), 'critico');
  assert.equal(classificarSulco(6, { critico: 4, atencao: 6 }), 'bom');
  assert.equal(classificarSulco(2.9), 'critico'); // padrão
});

test('eventos: status encerrado', () => {
  for (const s of ['Resolvido', 'fechado', 'Cancelado', 'Concluída']) assert.ok(eventoEncerrado(s), s);
  for (const s of ['Aberto', 'Em andamento', '', null, undefined]) assert.ok(!eventoEncerrado(s), String(s));
});

const regraPneu: RegraAlerta = {
  nome: 'Pneu fino em estoque',
  entidade: 'pneu',
  severidade: 'atencao',
  combinador: 'todas',
  condicoes: [
    { campo: 'sulco_mm', operador: 'lt', valor: 4 },
    { campo: 'sem_ativo', operador: 'eq', valor: true },
  ],
};

test('alertas: E exige todas as condições, OU basta uma', () => {
  assert.ok(avaliarRegra(regraPneu, { sulco_mm: 3, sem_ativo: true }));
  assert.ok(!avaliarRegra(regraPneu, { sulco_mm: 3, sem_ativo: false }));
  assert.ok(avaliarRegra({ ...regraPneu, combinador: 'qualquer' }, { sulco_mm: 9, sem_ativo: true }));
});

test('alertas: valor ausente só satisfaz "vazio" (e diferenças de texto)', () => {
  assert.ok(!avaliarRegra(regraPneu, { sulco_mm: null, sem_ativo: true }));
  const vazio: RegraAlerta = { ...regraPneu, condicoes: [{ campo: 'sulco_mm', operador: 'vazio' }] };
  assert.ok(avaliarRegra(vazio, { sulco_mm: null }));
  assert.ok(!avaliarRegra(vazio, { sulco_mm: 5 }));
  const texto: RegraAlerta = {
    ...regraPneu, entidade: 'ativo',
    condicoes: [{ campo: 'contrato', operador: 'eq', valor: 'sps' }],
  };
  assert.ok(avaliarRegra(texto, { contrato: 'SPS' }));
  assert.ok(!avaliarRegra(texto, { contrato: null }));
});

test('alertas: texto contém ignora acento e caixa', () => {
  const r: RegraAlerta = {
    ...regraPneu, entidade: 'evento',
    condicoes: [{ campo: 'tipo', operador: 'contem', valor: 'manutencao' }],
  };
  assert.ok(avaliarRegra(r, { tipo: 'Manutenção preventiva' }));
});

test('alertas: validarRegra normaliza e rejeita', () => {
  const ok = validarRegra({
    ...regraPneu,
    nome: '  Teste ',
    condicoes: [{ campo: 'sulco_mm', operador: 'lt', valor: '3,5' }],
  });
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.regra.nome, 'Teste');
    assert.equal(ok.regra.condicoes[0]!.valor, 3.5);
  }
  const ruins = [
    { ...regraPneu, nome: '' },
    { ...regraPneu, entidade: 'foguete' },
    { ...regraPneu, condicoes: [] },
    { ...regraPneu, condicoes: [{ campo: 'inexistente', operador: 'eq', valor: 1 }] },
    { ...regraPneu, condicoes: [{ campo: 'sulco_mm', operador: 'contem', valor: 'x' }] },
    { ...regraPneu, condicoes: [{ campo: 'sulco_mm', operador: 'lt', valor: 'abc' }] },
    { ...regraPneu, condicoes: [{ campo: 'sem_ativo', operador: 'eq', valor: 'sim' }] },
    { ...regraPneu, entidade: 'ativo', condicoes: [{ campo: 'classe', operador: 'eq', valor: 'Z' }] },
  ];
  for (const r of ruins) assert.equal(validarRegra(r).ok, false, JSON.stringify(r));
});

test('alertas: descreverCondicao em português', () => {
  assert.equal(descreverCondicao('pneu', { campo: 'sulco_mm', operador: 'lt', valor: 4 }), 'Sulco menor que 4 mm');
  assert.equal(descreverCondicao('ativo', { campo: 'disponivel', operador: 'eq', valor: false }), 'Disponível é igual a não');
});
