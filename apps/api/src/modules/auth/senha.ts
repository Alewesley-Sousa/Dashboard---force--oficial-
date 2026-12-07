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

/** Regra das senhas escolhidas pelas pessoas. Devolve a mensagem de erro, ou null se válida. */
export function erroDeSenha(senha: string): string | null {
  if (senha.length < SENHA_MIN) return `A senha precisa ter pelo menos ${SENHA_MIN} caracteres`;
  if (senha.length > SENHA_MAX) return `A senha pode ter no máximo ${SENHA_MAX} caracteres`;
  if (!/[a-z]/.test(senha)) return 'A senha precisa ter uma letra minúscula';
  if (!/[A-Z]/.test(senha)) return 'A senha precisa ter uma letra maiúscula';
  if (!/[0-9]/.test(senha)) return 'A senha precisa ter um número';
  if (!/[^A-Za-z0-9]/.test(senha)) return 'A senha precisa ter um símbolo (ex.: ! @ # -)';
  return null;
}

const MINUSCULAS = 'abcdefghijkmnopqrstuvwxyz';
const MAIUSCULAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const NUMEROS = '23456789';
const SIMBOLOS = '!@#$%&*-_+=?';

function sorteio(alfabeto: string): string {
  return alfabeto[randomInt(alfabeto.length)]!;
}

/** Senha provisória aleatória (12 caracteres, sem letras parecidas como 0/O e l/1), que já cumpre a regra. */
export function gerarSenhaProvisoria(): string {
  const todos = MINUSCULAS + MAIUSCULAS + NUMEROS + SIMBOLOS;
  const chars = [sorteio(MINUSCULAS), sorteio(MAIUSCULAS), sorteio(NUMEROS), sorteio(SIMBOLOS)];
  while (chars.length < 12) chars.push(sorteio(todos));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}
