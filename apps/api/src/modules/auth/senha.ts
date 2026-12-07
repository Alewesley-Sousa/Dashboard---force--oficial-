import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number, opcoes: object) => Promise<Buffer>;

const N = 16384;
const R = 8;
const P = 1;
const TAMANHO = 64;

/** Formato guardado: `scrypt$N$r$p$sal(base64)$hash(base64)`. */
export async function hashSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const derivada = await scryptAsync(senha, sal, TAMANHO, { N, r: R, p: P });
  return ['scrypt', N, R, P, sal.toString('base64'), derivada.toString('base64')].join('$');
}

export async function verificarSenha(senha: string, armazenado: string): Promise<boolean> {
  const partes = armazenado.split('$');
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const [, n, r, p, salB64, hashB64] = partes as [string, string, string, string, string, string];
  const esperado = Buffer.from(hashB64, 'base64');
  const derivada = await scryptAsync(senha, Buffer.from(salB64, 'base64'), esperado.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  });
  return derivada.length === esperado.length && timingSafeEqual(derivada, esperado);
}

/** Hash de uma senha que ninguém tem: serve para gastar o mesmo tempo quando o login não existe. */
let falso: Promise<string> | null = null;
export function hashFalso(): Promise<string> {
  falso ??= hashSenha(randomBytes(12).toString('hex'));
  return falso;
}

export const SENHA_MIN = 8;
export const SENHA_MAX = 128;

/** Bases muito comuns (só as letras da senha, em minúsculas). Senhas feitas delas + números/símbolos caem rápido em ataques de dicionário. */
const BASES_COMUNS = new Set([
  'senha', 'senhaforte', 'senhasegura', 'minhasenha', 'password', 'passw0rd', 'passwd', 'admin', 'administrador',
  'administrator', 'root', 'user', 'usuario', 'login', 'teste', 'test', 'mudar', 'mudarsenha', 'trocar', 'qwerty',
  'qwertyuiop', 'asdfgh', 'asdfghjkl', 'zxcvbn', 'zxcvbnm', 'abcdef', 'abcdefgh', 'abc', 'letmein', 'welcome',
  'bemvindo', 'force', 'forcelog', 'frota', 'caminhao', 'dashboard', 'brasil', 'flamengo', 'corinthians',
  'palmeiras', 'saopaulo', 'santos', 'vasco', 'gremio', 'cruzeiro', 'iloveyou', 'monkey', 'dragon', 'master',
  'sunshine', 'princess', 'football', 'futebol', 'amor', 'deus', 'jesus', 'empresa', 'mudar123',
]);

const SO_DIGITOS_COMUNS = new Set([
  '12345678', '123456789', '1234567890', '12345678910', '87654321', '987654321', '0987654321', '11111111',
  '00000000', '12341234', '1234abcd', '123123123', '11223344', '12121212', '69696969', '01234567',
]);

const SEQUENCIAS = ['abcdefghijklmnopqrstuvwxyz', '0123456789', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** Opções que dependem de quem está escolhendo a senha. */
export type OpcoesSenha = { minimo?: number; login?: string; nome?: string };

/**
 * Regra das senhas escolhidas pelas pessoas, seguindo NIST SP 800-63B-4 e OWASP: o que vale é o
 * **tamanho** e não ser uma senha previsível. Não se exige maiúscula/símbolo (isso empurra para
 * "Senha@123"); frases longas são bem-vindas. Devolve a mensagem de erro, ou null se válida.
 */
export function erroDeSenha(senha: string, opcoes: OpcoesSenha = {}): string | null {
  const minimo = opcoes.minimo ?? SENHA_MIN;
  if (senha.length < minimo) return `A senha precisa ter pelo menos ${minimo} caracteres`;
  if (senha.length > SENHA_MAX) return `A senha pode ter no máximo ${SENHA_MAX} caracteres`;

  const minusculas = senha.toLowerCase();
  const letras = minusculas.replace(/[^a-z]/g, '');
  const alfanumerica = minusculas.replace(/[^a-z0-9]/g, '');
  const previsivel = 'Essa senha é muito previsível. Prefira uma frase longa (ex.: quatro palavras que só você junta).';

  if (/^(.)\1+$/.test(senha)) return previsivel;
  if (SO_DIGITOS_COMUNS.has(alfanumerica) || BASES_COMUNS.has(letras)) return previsivel;
  const semSeparadores = alfanumerica;
  for (const seq of SEQUENCIAS) {
    const inversa = [...seq].reverse().join('');
    if (semSeparadores.length >= 6 && (seq.includes(semSeparadores) || inversa.includes(semSeparadores))) return previsivel;
  }
  const login = opcoes.login?.trim().toLowerCase();
  if (login && login.length >= 3 && alfanumerica.includes(login.replace(/[^a-z0-9]/g, ''))) {
    return 'A senha não pode conter o seu login';
  }
  const primeiroNome = opcoes.nome?.trim().toLowerCase().split(/\s+/)[0]?.replace(/[^a-z0-9]/g, '');
  if (primeiroNome && primeiroNome.length >= 4 && alfanumerica.includes(primeiroNome)) {
    return 'A senha não pode conter o seu nome';
  }
  return null;
}

const MINUSCULAS = 'abcdefghijkmnopqrstuvwxyz';
const MAIUSCULAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const NUMEROS = '23456789';
const SIMBOLOS = '!@#$%&*-_+=?';

function sorteio(alfabeto: string): string {
  return alfabeto[randomInt(alfabeto.length)]!;
}

/** Senha provisória aleatória (12 caracteres ou mais, sem letras parecidas como 0/O e l/1), que já cumpre a regra. */
export function gerarSenhaProvisoria(tamanho = 12): string {
  const todos = MINUSCULAS + MAIUSCULAS + NUMEROS + SIMBOLOS;
  const chars = [sorteio(MINUSCULAS), sorteio(MAIUSCULAS), sorteio(NUMEROS), sorteio(SIMBOLOS)];
  while (chars.length < Math.max(12, tamanho)) chars.push(sorteio(todos));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}
