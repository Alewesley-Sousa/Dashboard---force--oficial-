/**
 * Cria um usuário (ou redefine a senha de um existente) direto no banco, pelo terminal.
 * Use para criar o primeiro administrador:  pnpm usuario:criar
 */
import '../carregar-env.js';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { eq } from 'drizzle-orm';
import { db } from '@force/db/client';
import { PERFIS, usuarios, type Perfil } from '@force/db/schema';
import { hashSenha, erroDeSenha } from '../modules/auth/senha.js';
import { criarUsuario, LOGIN_RE } from '../modules/usuarios/usuarios.service.js';
import { normalizarLogin } from '../modules/auth/auth.service.js';

let mudo = false;
const saida = new Writable({
  write(chunk, codificacao, cb) {
    if (!mudo) process.stdout.write(chunk, codificacao);
    cb();
  },
});
const rl = createInterface({ input: process.stdin, output: saida, terminal: true });

function perguntar(texto: string, secreto = false): Promise<string> {
  return new Promise((resolve) => {
    rl.question(texto, (resposta) => {
      mudo = false;
      if (secreto) process.stdout.write('\n');
      resolve(resposta.trim());
    });
    mudo = secreto; // o texto da pergunta já foi escrito; o que for digitado agora não aparece
  });
}

async function pedirSenha(): Promise<string> {
  for (;;) {
    const senha = await perguntar('Senha (mín. 8, com maiúscula, minúscula, número e símbolo): ', true);
    const erro = erroDeSenha(senha);
    if (erro) {
      console.log(erro);
      continue;
    }
    if (senha !== (await perguntar('Repita a senha: ', true))) {
      console.log('As senhas não conferem.');
      continue;
    }
    return senha;
  }
}

async function main() {
  const login = normalizarLogin(await perguntar('Login (ex.: maria.silva): '));
  if (!LOGIN_RE.test(login)) throw new Error('Login inválido: use de 3 a 32 letras minúsculas, números, ponto, hífen ou sublinhado.');

  const existente = db.select().from(usuarios).where(eq(usuarios.login, login)).get();
  if (existente) {
    const resp = (await perguntar(`O usuário "${login}" já existe. Redefinir a senha? (s/N): `)).toLowerCase();
    if (resp !== 's') return console.log('Nada foi alterado.');
    db.update(usuarios)
      .set({ senha_hash: await hashSenha(await pedirSenha()), trocar_senha: false, ativo: true })
      .where(eq(usuarios.id, existente.id))
      .run();
    return console.log(`Senha de "${login}" redefinida.`);
  }

  const nome = await perguntar('Nome completo: ');
  const perfilDigitado = (await perguntar(`Perfil (${PERFIS.join('/')}) [admin]: `)) || 'admin';
  if (!(PERFIS as readonly string[]).includes(perfilDigitado)) throw new Error(`Perfil inválido: ${perfilDigitado}`);

  const criado = await criarUsuario({ login, nome, perfil: perfilDigitado as Perfil, senha: await pedirSenha(), trocarSenha: false });
  console.log(`Usuário "${criado.login}" criado com o perfil ${criado.perfil}.`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
