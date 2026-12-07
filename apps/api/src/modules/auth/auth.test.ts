/**
 * Login, perfis, proteção contra CSRF e trava de tentativas, de ponta a ponta
 * (app real, SQLite temporário com as migrações aplicadas).
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, beforeEach, describe, it } from 'node:test';

const pasta = mkdtempSync(path.join(tmpdir(), 'force-auth-'));
process.env.DATABASE_PATH = path.join(pasta, 'teste.sqlite');
delete process.env.CORS_ORIGINS;
delete process.env.CONFIAR_PROXY;

const { db, sqlite } = await import('@force/db/client');
const schema = await import('@force/db/schema');
const { migrate } = await import('drizzle-orm/better-sqlite3/migrator');
const { default: app } = await import('../../app.js');
const { criarUsuario, atualizarUsuario, redefinirSenha } = await import('../usuarios/usuarios.service.js');
const { limparBloqueios } = await import('./auth.service.js');
const { exigenciaDaRota, perfilPermite } = await import('./politica.js');
const { hashSenha, verificarSenha, erroDeSenha, gerarSenhaProvisoria } = await import('./senha.js');

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
migrate(db, { migrationsFolder: path.join(RAIZ, 'packages/db/migrations') });

after(() => {
  sqlite.close();
  rmSync(pasta, { recursive: true, force: true });
});

const SENHA = 'cavalo-azul-bateria-7';

beforeEach(() => {
  limparBloqueios();
  db.delete(schema.auditoria).run();
  db.delete(schema.sessoes).run();
  db.delete(schema.usuarios).run();
  db.delete(schema.configuracoes).run();
});

async function novoUsuario(login: string, perfil: 'admin' | 'editor' | 'leitor', trocarSenha = false) {
  return criarUsuario({ login, nome: `Usuário ${login}`, perfil, senha: SENHA, trocarSenha });
}

const json = (corpo: unknown, extra: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...extra },
  body: JSON.stringify(corpo),
});

async function entrar(login: string, senha = SENHA): Promise<string> {
  const r = await app.request('/auth/login', json({ login, senha }));
  assert.equal(r.status, 200);
  const cookie = r.headers.get('set-cookie') ?? '';
  const par = cookie.split(';')[0];
  assert.ok(par?.startsWith('force_sessao='), 'cookie de sessão esperado');
  return par;
}

const comCookie = (cookie: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { ...(init.headers as Record<string, string>), cookie },
});

describe('senha', () => {
  it('guarda hash (não a senha) e confere corretamente', async () => {
    const h = await hashSenha('abc12345');
    assert.ok(h.startsWith('scrypt$'));
    assert.ok(!h.includes('abc12345'));
    assert.equal(await verificarSenha('abc12345', h), true);
    assert.equal(await verificarSenha('outra-senha', h), false);
    assert.equal(await verificarSenha('x', 'lixo'), false);
  });

  it('exige tamanho e recusa senhas previsíveis, sem obrigar maiúscula nem símbolo', () => {
    assert.match(erroDeSenha('curta') ?? '', /pelo menos 8/);
    assert.match(erroDeSenha('cavalo-azul', { minimo: 20 }) ?? '', /pelo menos 20/);
    for (const ruim of ['Senha@12345', '12345678', 'abcdefgh', 'aaaaaaaaaa', 'qwertyuiop', 'Admin#2024', 'Force123!']) {
      assert.match(erroDeSenha(ruim) ?? '', /previsível/, ruim);
    }
    // frase longa só de minúsculas é aceita: o tamanho é o que importa
    assert.equal(erroDeSenha('cavalo azul bateria grampo'), null);
    assert.equal(erroDeSenha('cavalo-azul-bateria-7'), null);
  });

  it('recusa senha que contém o login ou o primeiro nome', () => {
    assert.match(erroDeSenha('maria-gosta-de-cafe', { login: 'maria' }) ?? '', /login/);
    assert.match(erroDeSenha('joaquim-gosta-de-cafe', { nome: 'Joaquim Silva' }) ?? '', /nome/);
    assert.equal(erroDeSenha('gosta-de-cafe-forte', { login: 'maria', nome: 'Maria Silva' }), null);
  });

  it('gera senhas provisórias que cumprem a regra e não se repetem', () => {
    const vistas = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const s = gerarSenhaProvisoria();
      assert.equal(s.length, 12);
      assert.equal(erroDeSenha(s), null);
      vistas.add(s);
    }
    assert.equal(vistas.size, 50);
  });
});

describe('política de acesso', () => {
  it('classifica as rotas', () => {
    assert.equal(exigenciaDaRota('GET', '/health'), 'publica');
    assert.equal(exigenciaDaRota('POST', '/auth/login'), 'publica');
    assert.equal(exigenciaDaRota('GET', '/auth/eu'), 'qualquer');
    assert.equal(exigenciaDaRota('GET', '/ativos'), 'qualquer');
    assert.equal(exigenciaDaRota('POST', '/ativos'), 'editor');
    assert.equal(exigenciaDaRota('POST', '/alertas/testar'), 'qualquer');
    assert.equal(exigenciaDaRota('GET', '/configuracoes'), 'qualquer');
    assert.equal(exigenciaDaRota('PUT', '/configuracoes'), 'admin');
    assert.equal(exigenciaDaRota('GET', '/backup'), 'admin');
    assert.equal(exigenciaDaRota('GET', '/backup/x/download'), 'admin');
    assert.equal(exigenciaDaRota('GET', '/usuarios'), 'admin');
    assert.equal(exigenciaDaRota('GET', '/auditoria'), 'admin');
  });

  it('hierarquia de perfis', () => {
    assert.equal(perfilPermite('leitor', 'qualquer'), true);
    assert.equal(perfilPermite('leitor', 'editor'), false);
    assert.equal(perfilPermite('editor', 'editor'), true);
    assert.equal(perfilPermite('editor', 'admin'), false);
    assert.equal(perfilPermite('admin', 'admin'), true);
  });
});

describe('login e sessão', () => {
  it('sem login nada passa, exceto /health', async () => {
    assert.equal((await app.request('/ativos')).status, 401);
    assert.equal((await app.request('/backup')).status, 401);
    const saude = await app.request('/health');
    assert.equal(saude.status, 200);
  });

  it('entra, consulta /auth/eu e sai (a sessão deixa de valer)', async () => {
    await novoUsuario('ana', 'editor');
    const cookie = await entrar('ana');

    const eu = await app.request('/auth/eu', comCookie(cookie));
    assert.equal(eu.status, 200);
    assert.equal(((await eu.json()) as { usuario: { login: string } }).usuario.login, 'ana');

    assert.equal((await app.request('/auth/logout', comCookie(cookie, { method: 'POST' }))).status, 200);
    assert.equal((await app.request('/auth/eu', comCookie(cookie))).status, 401);
  });

  it('cookie é HttpOnly e SameSite=Lax; a resposta não traz hash de senha', async () => {
    await novoUsuario('ana', 'editor');
    const r = await app.request('/auth/login', json({ login: 'ANA ', senha: SENHA }));
    const c = r.headers.get('set-cookie') ?? '';
    assert.match(c, /HttpOnly/i);
    assert.match(c, /SameSite=Lax/i);
    assert.ok(!JSON.stringify(await r.json()).includes('scrypt'));
  });

  it('senha errada e usuário inexistente dão a mesma resposta', async () => {
    await novoUsuario('ana', 'editor');
    const a = await app.request('/auth/login', json({ login: 'ana', senha: 'errada-errada' }));
    const b = await app.request('/auth/login', json({ login: 'ninguem', senha: 'errada-errada' }));
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.deepEqual(await a.json(), await b.json());
  });

  it('bloqueia depois de 5 tentativas erradas', async () => {
    await novoUsuario('ana', 'editor');
    for (let i = 0; i < 5; i++) {
      assert.equal((await app.request('/auth/login', json({ login: 'ana', senha: 'errada-errada' }))).status, 401);
    }
    const bloqueada = await app.request('/auth/login', json({ login: 'ana', senha: SENHA }));
    assert.equal(bloqueada.status, 429);
  });

  it('usuário desativado não entra', async () => {
    const admin = await novoUsuario('chefe', 'admin');
    const u = await novoUsuario('ana', 'editor');
    atualizarUsuario(u.id, admin.id, { ativo: false });
    assert.equal((await app.request('/auth/login', json({ login: 'ana', senha: SENHA }))).status, 401);
  });

  it('senha provisória: só libera o sistema depois de trocar', async () => {
    await novoUsuario('ana', 'editor', true);
    const cookie = await entrar('ana');
    const bloqueado = await app.request('/ativos', comCookie(cookie));
    assert.equal(bloqueado.status, 403);
    assert.equal(((await bloqueado.json()) as { error: { code: string } }).error.code, 'TROCAR_SENHA');

    const fraca = await app.request('/auth/senha', comCookie(cookie, json({ senha_atual: SENHA, senha_nova: 'curta' })));
    assert.equal(fraca.status, 400);

    const igual = await app.request('/auth/senha', comCookie(cookie, json({ senha_atual: SENHA, senha_nova: SENHA })));
    assert.equal(igual.status, 400);

    const ok = await app.request('/auth/senha', comCookie(cookie, json({ senha_atual: SENHA, senha_nova: 'luz-verde-janela-42' })));
    assert.equal(ok.status, 200);
    assert.equal((await app.request('/ativos', comCookie(cookie))).status, 200);
    assert.equal((await app.request('/auth/login', json({ login: 'ana', senha: 'luz-verde-janela-42' }))).status, 200);
  });

  it('cria com senha gerada e redefine gerando outra (esqueci a senha)', async () => {
    const criado = await criarUsuario({ login: 'gera', nome: 'Gera', perfil: 'leitor' });
    assert.ok('senha_provisoria' in criado);
    const provisoria = (criado as { senha_provisoria: string }).senha_provisoria;
    assert.equal(criado.trocar_senha, true);
    assert.equal((await app.request('/auth/login', json({ login: 'gera', senha: provisoria }))).status, 200);

    const nova = await redefinirSenha(criado.id);
    assert.notEqual(nova, provisoria);
    assert.equal((await app.request('/auth/login', json({ login: 'gera', senha: provisoria }))).status, 401);
    assert.equal((await app.request('/auth/login', json({ login: 'gera', senha: nova }))).status, 200);
  });
});

describe('perfis nas rotas', () => {
  it('leitor lê, mas não altera', async () => {
    await novoUsuario('leo', 'leitor');
    const cookie = await entrar('leo');
    assert.equal((await app.request('/ativos', comCookie(cookie))).status, 200);
    assert.equal((await app.request('/ativos', comCookie(cookie, json({ codigo: 'X1' })))).status, 403);
  });

  it('editor altera dados, mas não administra', async () => {
    await novoUsuario('edu', 'editor');
    const cookie = await entrar('edu');
    const criar = await app.request('/ativos', comCookie(cookie, json({})));
    assert.notEqual(criar.status, 401);
    assert.notEqual(criar.status, 403);
    assert.equal((await app.request('/usuarios', comCookie(cookie))).status, 403);
    assert.equal((await app.request('/auditoria', comCookie(cookie))).status, 403);
    assert.equal((await app.request('/backup', comCookie(cookie))).status, 403);
  });

  it('administrador acessa usuários e auditoria', async () => {
    await novoUsuario('chefe', 'admin');
    const cookie = await entrar('chefe');
    assert.equal((await app.request('/usuarios', comCookie(cookie))).status, 200);
    assert.equal((await app.request('/auditoria', comCookie(cookie))).status, 200);
  });
});

describe('proteção contra CSRF', () => {
  it('escrita vinda de outra origem é recusada, mesmo com sessão válida', async () => {
    await novoUsuario('edu', 'editor');
    const cookie = await entrar('edu');
    const r = await app.request('/ativos', comCookie(cookie, json({}, { origin: 'https://site-malicioso.example' })));
    assert.equal(r.status, 403);
    assert.equal(((await r.json()) as { error: { code: string } }).error.code, 'ORIGEM_NEGADA');
  });

  it('origem conhecida passa', async () => {
    await novoUsuario('edu', 'editor');
    const cookie = await entrar('edu');
    const r = await app.request('/ativos', comCookie(cookie, json({}, { origin: 'http://localhost:5173' })));
    assert.notEqual(r.status, 403);
  });

  it('mesma origem do servidor (proxy reverso) passa', async () => {
    await novoUsuario('edu', 'editor');
    const cookie = await entrar('edu');
    const r = await app.request(
      'http://intranet.local/ativos',
      comCookie(cookie, json({}, { origin: 'http://intranet.local', host: 'intranet.local' })),
    );
    assert.notEqual(r.status, 403);
  });
});

describe('administração de usuários', () => {
  it('não deixa o sistema sem administrador nem o admin mexer na própria conta', async () => {
    const admin = await novoUsuario('chefe', 'admin');
    // único administrador: não pode se rebaixar
    assert.throws(() => atualizarUsuario(admin.id, admin.id, { perfil: 'editor' }), /administrador/i);

    const outro = await novoUsuario('outro', 'admin');
    // com dois, ainda não pode alterar a própria conta
    assert.throws(() => atualizarUsuario(admin.id, admin.id, { perfil: 'editor' }), /própria/i);

    // um rebaixa o outro; o que sobrou não pode ser desativado
    atualizarUsuario(outro.id, admin.id, { perfil: 'editor' });
    assert.throws(() => atualizarUsuario(admin.id, outro.id, { ativo: false }), /administrador/i);
  });

  it('login duplicado e inválido são recusados', async () => {
    await novoUsuario('ana', 'editor');
    await assert.rejects(() => novoUsuario('ANA', 'editor'), /já existe/i);
    await assert.rejects(() => novoUsuario('a b', 'editor'), /login/i);
  });
});

describe('sessão e senha provisória', () => {
  const definir = (chave: string, valor: number) =>
    db.insert(schema.configuracoes).values({ chave, valor: String(valor) }).onConflictDoUpdate({
      target: schema.configuracoes.chave,
      set: { valor: String(valor) },
    }).run();

  it('derruba a sessão parada além do limite de inatividade e renova a que está em uso', async () => {
    await novoUsuario('ana', 'editor');
    definir('sessao_inativa_minutos', 30);
    const cookie = await entrar('ana');

    sqlite.prepare("UPDATE sessoes SET ultimo_uso_em = datetime('now', '-5 minutes')").run();
    assert.equal((await app.request('/auth/eu', comCookie(cookie))).status, 200);
    const renovada = sqlite.prepare('SELECT ultimo_uso_em AS u FROM sessoes').get() as { u: string };
    assert.ok(Date.now() - new Date(renovada.u.replace(' ', 'T') + 'Z').getTime() < 60_000);

    sqlite.prepare("UPDATE sessoes SET ultimo_uso_em = datetime('now', '-31 minutes')").run();
    assert.equal((await app.request('/auth/eu', comCookie(cookie))).status, 401);
  });

  it('com inatividade 0 a sessão só expira no limite absoluto', async () => {
    await novoUsuario('ana', 'editor');
    definir('sessao_inativa_minutos', 0);
    const cookie = await entrar('ana');
    sqlite.prepare("UPDATE sessoes SET ultimo_uso_em = datetime('now', '-3 days'), criado_em = datetime('now', '-3 days')").run();
    assert.equal((await app.request('/auth/eu', comCookie(cookie))).status, 200);
  });

  it('senha provisória vencida não entra; só avisa depois de acertar a senha', async () => {
    const criado = (await criarUsuario({ login: 'gera', nome: 'Gera', perfil: 'leitor' })) as { id: number; senha_provisoria: string };
    sqlite.prepare("UPDATE usuarios SET provisoria_expira_em = datetime('now', '-1 hour')").run();

    const vencida = await app.request('/auth/login', json({ login: 'gera', senha: criado.senha_provisoria }));
    assert.equal(vencida.status, 401);
    assert.equal(((await vencida.json()) as { error: { code: string } }).error.code, 'SENHA_PROVISORIA_VENCIDA');

    const errada = await app.request('/auth/login', json({ login: 'gera', senha: 'outra-coisa-qualquer' }));
    assert.equal(((await errada.json()) as { error: { code: string } }).error.code, 'CREDENCIAIS_INVALIDAS');

    const nova = await redefinirSenha(criado.id);
    assert.equal((await app.request('/auth/login', json({ login: 'gera', senha: nova }))).status, 200);
  });

  it('admin encerra as sessões de outra pessoa', async () => {
    await novoUsuario('adm', 'admin');
    const ana = await novoUsuario('ana', 'editor');
    const cookieAna = await entrar('ana');
    const cookieAdm = await entrar('adm');

    const lista = await app.request('/usuarios', comCookie(cookieAdm));
    const itens = ((await lista.json()) as { itens: Array<{ login: string; sessoes_ativas: number }> }).itens;
    assert.equal(itens.find((u) => u.login === 'ana')?.sessoes_ativas, 1);

    const r = await app.request(`/usuarios/${ana.id}/encerrar-sessoes`, comCookie(cookieAdm, { method: 'POST' }));
    assert.equal(r.status, 200);
    assert.equal((await app.request('/auth/eu', comCookie(cookieAna))).status, 401);
    assert.equal((await app.request('/auth/eu', comCookie(cookieAdm))).status, 200);
  });

  it('o tamanho mínimo vem de Configurações', async () => {
    await novoUsuario('ana', 'editor');
    definir('senha_tamanho_minimo', 30);
    const cookie = await entrar('ana');
    const r = await app.request('/auth/senha', comCookie(cookie, json({ senha_atual: SENHA, senha_nova: 'luz-verde-janela-42' })));
    assert.equal(r.status, 400);
    const politica = await app.request('/auth/politica-senha', comCookie(cookie));
    assert.equal(((await politica.json()) as { minimo: number }).minimo, 30);
  });
});
