/**
 * Testes da sincronização (campos rígidos e itens ausentes) contra um SQLite temporário,
 * com as migrações reais aplicadas. Rode com `pnpm --filter @force/api test`.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, beforeEach, describe, it } from 'node:test';

// O banco é escolhido na importação de `@force/db/client`: defina o caminho antes.
const pasta = mkdtempSync(path.join(tmpdir(), 'force-sync-'));
process.env.DATABASE_PATH = path.join(pasta, 'teste.sqlite');

const { db, sqlite } = await import('@force/db/client');
const schema = await import('@force/db/schema');
const { migrate } = await import('drizzle-orm/better-sqlite3/migrator');
const rigidez = await import('./rigidez.js');
const ausentes = await import('./ausentes.js');

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
migrate(db, { migrationsFolder: path.join(RAIZ, 'packages/db/migrations') });

after(() => {
  sqlite.close();
  rmSync(pasta, { recursive: true, force: true });
});

beforeEach(() => {
  for (const t of [
    schema.mudancasPendentes,
    schema.itensAusentes,
    schema.eventos,
    schema.pneus,
    schema.subAtivos,
    schema.ativos,
    schema.configuracoes,
  ]) {
    db.delete(t as typeof schema.ativos).run();
  }
});

const RIGIDOS_ATIVO = { ativo: ['placa'], sub_ativo: [], pneu: [] };

describe('campos rígidos', () => {
  it('não aplica o campo rígido que mudou e registra a pendência', () => {
    const atual = { placa: 'AAA1111', marca: 'Ford' };
    const saida = rigidez.aplicarRigidez('ativo', 'V1', atual, { placa: 'BBB2222', marca: 'Fiat' }, 'google', RIGIDOS_ATIVO);

    assert.deepEqual(saida, { marca: 'Fiat' });
    const lista = rigidez.listarMudancas();
    assert.equal(lista.length, 1);
    assert.equal(lista[0]?.campo, 'placa');
    assert.equal(lista[0]?.valor_atual, 'AAA1111');
    assert.equal(lista[0]?.valor_novo, 'BBB2222');
    assert.equal(lista[0]?.origem, 'google');
  });

  it('valor igual (inclusive vazio, "-" e null) não gera pendência', () => {
    rigidez.aplicarRigidez('ativo', 'V1', { placa: 'AAA1111' }, { placa: 'AAA1111' }, 'manual', RIGIDOS_ATIVO);
    rigidez.aplicarRigidez('ativo', 'V2', { placa: null }, { placa: '-' }, 'manual', RIGIDOS_ATIVO);
    assert.equal(rigidez.contarMudancasPendentes(), 0);
  });

  it('a pendência some quando a planilha volta a concordar', () => {
    rigidez.aplicarRigidez('ativo', 'V1', { placa: 'AAA1111' }, { placa: 'BBB2222' }, 'google', RIGIDOS_ATIVO);
    assert.equal(rigidez.contarMudancasPendentes(), 1);
    rigidez.aplicarRigidez('ativo', 'V1', { placa: 'AAA1111' }, { placa: 'AAA1111' }, 'google', RIGIDOS_ATIVO);
    assert.equal(rigidez.contarMudancasPendentes(), 0);
  });

  it('campo fora da lista de rígidos passa direto', () => {
    const saida = rigidez.aplicarRigidez('ativo', 'V1', { marca: 'Ford' }, { marca: 'Fiat' }, 'google', RIGIDOS_ATIVO);
    assert.deepEqual(saida, { marca: 'Fiat' });
    assert.equal(rigidez.contarMudancasPendentes(), 0);
  });

  it('aceitar grava o valor novo e remove a pendência', () => {
    db.insert(schema.ativos).values({ codigo: 'V1', placa: 'AAA1111' }).run();
    rigidez.aplicarRigidez('ativo', 'V1', { placa: 'AAA1111' }, { placa: 'BBB2222' }, 'google', RIGIDOS_ATIVO);
    const [m] = rigidez.listarMudancas();
    assert.ok(m);

    rigidez.aceitarMudanca(m.id);

    const ativo = db.select().from(schema.ativos).all()[0];
    assert.equal(ativo?.placa, 'BBB2222');
    assert.equal(rigidez.contarMudancasPendentes(), 0);
  });

  it('rejeitar mantém o valor e não reabre com o mesmo valor da planilha', () => {
    db.insert(schema.ativos).values({ codigo: 'V1', placa: 'AAA1111' }).run();
    rigidez.aplicarRigidez('ativo', 'V1', { placa: 'AAA1111' }, { placa: 'BBB2222' }, 'google', RIGIDOS_ATIVO);
    const [m] = rigidez.listarMudancas();
    assert.ok(m);
    rigidez.rejeitarMudanca(m.id);
    assert.equal(rigidez.contarMudancasPendentes(), 0);

    // A planilha repete o mesmo valor: continua rejeitada.
    rigidez.aplicarRigidez('ativo', 'V1', { placa: 'AAA1111' }, { placa: 'BBB2222' }, 'google', RIGIDOS_ATIVO);
    assert.equal(rigidez.contarMudancasPendentes(), 0);

    // A planilha traz outro valor: volta a pedir decisão.
    rigidez.aplicarRigidez('ativo', 'V1', { placa: 'AAA1111' }, { placa: 'CCC3333' }, 'google', RIGIDOS_ATIVO);
    assert.equal(rigidez.contarMudancasPendentes(), 1);
  });

  it('salva e lê a configuração, ignorando campos inválidos', () => {
    const salvo = rigidez.salvarCamposRigidos({ ativo: ['placa', 'campo_que_nao_existe'], sub_ativo: [], pneu: [] });
    assert.deepEqual(salvo.ativo, ['placa']);
    assert.deepEqual(rigidez.obterCamposRigidos().ativo, ['placa']);
  });
});

const vazias = { ativos: [], sub_ativos: [], pneus: [], eventos: [] };

describe('itens ausentes', () => {
  beforeEach(() => {
    db.insert(schema.ativos).values([{ codigo: 'V1' }, { codigo: 'V2' }, { codigo: 'V3' }]).run();
  });

  it('marca como ausente o que está no sistema e não veio na planilha', () => {
    const r = ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: 'V1' }] });
    assert.deepEqual(r.ativo, { pendentes: 2, novos: 2 });
    assert.deepEqual(
      ausentes.listarAusentes().pendentes.map((i) => i.codigo).sort(),
      ['V2', 'V3'],
    );
  });

  it('ignora a aba sem nenhum código (não afirma que tudo sumiu)', () => {
    const r = ausentes.registrarAusentes(vazias);
    assert.equal(r.ativo, null);
    assert.equal(ausentes.contarAusentesPendentes(), 0);
  });

  it('compara código sem diferenciar maiúsculas e espaços', () => {
    ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: ' v1 ' }, { codigo: 'v2' }, { codigo: 'V3' }] });
    assert.equal(ausentes.contarAusentesPendentes(), 0);
  });

  it('quem volta para a planilha deixa de ser ausente', () => {
    ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: 'V1' }] });
    ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: 'V1' }, { codigo: 'V2' }] });
    assert.deepEqual(ausentes.listarAusentes().pendentes.map((i) => i.codigo), ['V3']);
  });

  it('"mantido" continua mantido nas próximas sincronizações', () => {
    ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: 'V1' }] });
    const v2 = ausentes.listarAusentes().pendentes.find((i) => i.codigo === 'V2');
    assert.ok(v2);
    ausentes.manterAusente(v2.id);

    const r = ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: 'V1' }] });
    assert.equal(r.ativo?.novos, 0);
    assert.deepEqual(ausentes.listarAusentes().mantidos.map((i) => i.codigo), ['V2']);
    assert.equal(ausentes.contarAusentesPendentes(), 1);
  });

  it('enviar para a Lixeira exclui logicamente e encerra o aviso', () => {
    ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: 'V1' }] });
    const v3 = ausentes.listarAusentes().pendentes.find((i) => i.codigo === 'V3');
    assert.ok(v3);

    ausentes.enviarAusenteParaLixeira(v3.id);

    const ativo = db.select().from(schema.ativos).all().find((a) => a.codigo === 'V3');
    assert.ok(ativo?.excluido_em);
    assert.equal(ausentes.contarAusentesPendentes(), 1);
  });

  it('ação em lote não para no primeiro erro', () => {
    ausentes.registrarAusentes({ ...vazias, ativos: [{ codigo: 'V1' }] });
    const ids = ausentes.listarAusentes().pendentes.map((i) => i.id);
    const r = ausentes.aplicarAusentesEmLote([...ids, 99999], 'manter');
    assert.equal(r.ok, ids.length);
    assert.equal(r.falhas.length, 1);
    assert.equal(ausentes.contarAusentesPendentes(), 0);
  });
});
