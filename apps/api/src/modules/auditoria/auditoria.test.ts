import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
const { listarAuditoria } = await import('./auditoria.service.js');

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

const SENHA = 'Senha-segura-1';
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
