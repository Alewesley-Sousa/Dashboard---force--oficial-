import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq } from 'drizzle-orm';
import { after, beforeEach, describe, it } from 'node:test';

const pasta = mkdtempSync(path.join(tmpdir(), 'force-audit-'));
process.env.DATABASE_PATH = path.join(pasta, 'teste.sqlite');
delete process.env.CORS_ORIGINS;

const { db, sqlite } = await import('@force/db/client');
const schema = await import('@force/db/schema');
const { migrate } = await import('drizzle-orm/better-sqlite3/migrator');
const { default: app } = await import('../../app.js');
const { criarUsuario } = await import('../usuarios/usuarios.service.js');
const { limparBloqueios } = await import('../auth/auth.service.js');
const { descrever } = await import('./descrever.js');
const { listarAuditoria, registrarAuditoria, verificarIntegridade, aplicarRetencaoAuditoria, exportarAuditoriaCsv } =
  await import('./auditoria.service.js');

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
migrate(db, { migrationsFolder: path.join(RAIZ, 'packages/db/migrations') });

after(() => {
  sqlite.close();
  rmSync(pasta, { recursive: true, force: true });
});

beforeEach(() => {
  limparBloqueios();
  db.delete(schema.auditoria).run();
  db.delete(schema.sessoes).run();
  db.delete(schema.usuarios).run();
});

const SENHA = 'cavalo-azul-bateria-7';
const lista = () => listarAuditoria({ pagina: 1, porPagina: 100 }).itens;

async function entrar(login: string) {
  const r = await app.request('/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ login, senha: SENHA }),
  });
  return (r.headers.get('set-cookie') ?? '').split(';')[0] as string;
}

describe('descrição das ações', () => {
  it('traduz rotas conhecidas', () => {
    assert.equal(descrever('DELETE', '/ativos/ABC123').resumo, 'Enviou ativo ABC123 para a Lixeira');
    assert.equal(descrever('POST', '/pneus/P1/restaurar').resumo, 'Restaurou pneu P1 da Lixeira');
    assert.equal(descrever('PATCH', '/sub-ativos/R-9').codigo, 'R-9');
    assert.equal(descrever('POST', '/imports/tudo').resumo, 'Importou planilha (todas as abas)');
    assert.equal(descrever('POST', '/sincronizacao/mudancas/12/aceitar').resumo, 'Aceitou mudança #12');
    assert.equal(descrever('PUT', '/configuracoes').resumo, 'Alterou configurações');
    assert.equal(descrever('POST', '/usuarios/3/senha').resumo, 'Redefiniu a senha do usuário #3');
  });

  it('decodifica o código e cai num texto genérico para o resto', () => {
    assert.equal(descrever('DELETE', '/ativos/A%2FB').codigo, 'A/B');
    assert.equal(descrever('POST', '/qualquer/coisa').resumo, 'POST /qualquer/coisa');
  });
});

describe('registro automático', () => {
  it('grava quem, o quê e o resultado das alterações, e ignora leituras', async () => {
    await criarUsuario({ login: 'edu', nome: 'Edu', perfil: 'editor', senha: SENHA, trocarSenha: false });
    const cookie = await entrar('edu');

    await app.request('/ativos', { headers: { cookie } }); // leitura: não entra
    await app.request('/ativos/NAO-EXISTE', { method: 'DELETE', headers: { cookie } });

    const itens = lista();
    const exclusao = itens.find((i) => i.entidade === 'ativo');
    assert.ok(exclusao, 'exclusão deve estar na auditoria');
    assert.equal(exclusao.usuario_login, 'edu');
    assert.equal(exclusao.codigo, 'NAO-EXISTE');
    assert.equal(exclusao.status, 404);
    assert.match(exclusao.resumo, /não concluído: 404/);
    assert.equal(itens.filter((i) => i.evento === 'requisicao').length, 1);
    assert.ok(itens.some((i) => i.evento === 'login'));
  });

  it('registra login com falha sem guardar a senha', async () => {
    await criarUsuario({ login: 'edu', nome: 'Edu', perfil: 'editor', senha: SENHA, trocarSenha: false });
    await app.request('/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ login: 'edu', senha: 'senha-errada-123' }),
    });
    const [falha] = lista();
    assert.equal(falha?.evento, 'login_falhou');
    assert.equal(falha?.usuario_login, 'edu');
    const bruto = JSON.stringify(db.select().from(schema.auditoria).all());
    assert.ok(!bruto.includes('senha-errada-123'));
  });

  it('escrita sem login não enche a auditoria', async () => {
    await app.request('/ativos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(lista().length, 0);
  });

  it('filtra por usuário, evento e texto', async () => {
    await criarUsuario({ login: 'edu', nome: 'Edu', perfil: 'editor', senha: SENHA, trocarSenha: false });
    const cookie = await entrar('edu');
    await app.request('/ativos/ZZ9', { method: 'DELETE', headers: { cookie } });

    assert.equal(listarAuditoria({ pagina: 1, porPagina: 50, evento: 'login' }).total, 1);
    assert.equal(listarAuditoria({ pagina: 1, porPagina: 50, usuario: 'EDU' }).total, 2);
    assert.equal(listarAuditoria({ pagina: 1, porPagina: 50, busca: 'ZZ9' }).total, 1);
    assert.equal(listarAuditoria({ pagina: 1, porPagina: 50, usuario: 'outro' }).total, 0);
  });
});

describe('rastreabilidade', () => {
  const grava = (resumo: string) => registrarAuditoria({ evento: 'requisicao', usuario_login: 'edu', detalhes: { resumo } });

  it('encadeia os registros e confere a integridade', () => {
    grava('um'); grava('dois'); grava('três');
    const r = verificarIntegridade();
    assert.equal(r.ok, true);
    assert.equal(r.verificados, 3);
  });

  it('detecta registro alterado', () => {
    grava('um'); grava('dois'); grava('três');
    const meio = lista()[1]!;
    sqlite.prepare('UPDATE auditoria SET ip = ? WHERE id = ?').run('1.2.3.4', meio.id);
    const r = verificarIntegridade();
    assert.equal(r.ok, false);
    assert.equal(r.quebra_em, meio.id);
  });

  it('detecta registro removido do meio', () => {
    grava('um'); grava('dois'); grava('três');
    const [terceiro, segundo] = lista();
    sqlite.prepare('DELETE FROM auditoria WHERE id = ?').run(segundo!.id);
    const r = verificarIntegridade();
    assert.equal(r.ok, false);
    assert.equal(r.quebra_em, terceiro!.id);
  });

  it('retenção apaga o antigo, registra a limpeza e mantém a corrente válida', () => {
    db.insert(schema.configuracoes).values({ chave: 'auditoria_retencao_dias', valor: '30' }).onConflictDoUpdate({
      target: schema.configuracoes.chave,
      set: { valor: '30' },
    }).run();
    try {
      grava('velho'); grava('novo-1'); grava('novo-2');
      const velho = lista()[2]!;
      sqlite.prepare("UPDATE auditoria SET quando = datetime('now', '-90 days') WHERE id = ?").run(velho.id);
      assert.equal(aplicarRetencaoAuditoria(), 1);
      const eventos = lista().map((l) => l.evento);
      assert.ok(eventos.includes('limpeza'));
      assert.equal(lista().some((l) => l.resumo === 'velho'), false);
      assert.equal(verificarIntegridade().ok, true);
    } finally {
      db.delete(schema.configuracoes).where(eq(schema.configuracoes.chave, 'auditoria_retencao_dias')).run();
    }
  });

  it('com retenção 0 nada é apagado', () => {
    db.insert(schema.configuracoes).values({ chave: 'auditoria_retencao_dias', valor: '0' }).onConflictDoUpdate({
      target: schema.configuracoes.chave,
      set: { valor: '0' },
    }).run();
    try {
      grava('velho');
      sqlite.prepare("UPDATE auditoria SET quando = datetime('now', '-2000 days')").run();
      assert.equal(aplicarRetencaoAuditoria(), 0);
      assert.equal(lista().length, 1);
    } finally {
      db.delete(schema.configuracoes).where(eq(schema.configuracoes.chave, 'auditoria_retencao_dias')).run();
    }
  });

  it('registra acesso negado por falta de permissão', async () => {
    await criarUsuario({ login: 'leo', nome: 'Leo', perfil: 'leitor', senha: SENHA, trocarSenha: false });
    const cookie = await entrar('leo');
    const r = await app.request('/usuarios', { headers: { cookie } });
    assert.equal(r.status, 403);
    const negado = lista().find((l) => l.evento === 'acesso_negado');
    assert.equal(negado?.usuario_login, 'leo');
    assert.equal(negado?.status, 403);
  });

  it('não deixa quebra de linha forjar registro', () => {
    registrarAuditoria({ evento: 'login_falhou', usuario_login: 'x\n2026-01-01 admin login', detalhes: { resumo: 'a\nb' } });
    const [l] = lista();
    assert.ok(!/[\r\n]/.test(l!.usuario_login ?? ''));
    assert.ok(!/[\r\n]/.test(l!.resumo));
  });

  it('exporta CSV neutralizando fórmulas', () => {
    grava('=1+1');
    const { csv, linhas } = exportarAuditoriaCsv({});
    assert.equal(linhas, 1);
    assert.ok(csv.includes("\"'=1+1\""));
    assert.ok(csv.startsWith('\uFEFFid;quando_utc'));
  });
});
