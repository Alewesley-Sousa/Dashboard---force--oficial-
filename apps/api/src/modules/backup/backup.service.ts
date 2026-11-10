import { mkdirSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { DATABASE_PATH, sqlite } from '@force/db/client';

/**
 * Backups do banco SQLite.
 *
 * Usa `sqlite.backup()` (API online do SQLite): gera uma cópia consistente
 * com a API rodando, sem precisar parar nada.
 *
 * Variáveis de ambiente:
 * - `BACKUP_DIR`             pasta dos backups (padrão: `<pasta do banco>/backups`)
 * - `BACKUP_INTERVALO_HORAS` intervalo do backup automático (padrão 24; 0 desliga)
 * - `BACKUP_MANTER`          quantos backups automáticos manter (padrão 14)
 *
 * Backups manuais (botão na tela) nunca são apagados automaticamente.
 */

export type Origem = 'auto' | 'manual';

export type BackupInfo = {
  nome: string;
  origem: Origem;
  tamanho: number;
  criado_em: string;
};

const NOME_RE = /^force-\d{8}-\d{6}-(auto|manual)\.sqlite$/;

function numeroEnv(nome: string, padrao: number): number {
  const n = Number(process.env[nome]);
  return Number.isFinite(n) && n >= 0 ? n : padrao;
}

export const BACKUP_DIR = process.env.BACKUP_DIR
  ? path.resolve(process.env.BACKUP_DIR)
  : path.join(path.dirname(DATABASE_PATH), 'backups');

export const INTERVALO_HORAS = numeroEnv('BACKUP_INTERVALO_HORAS', 24);
export const MANTER = Math.max(1, Math.floor(numeroEnv('BACKUP_MANTER', 14)));

export function nomeValido(nome: string): boolean {
  return NOME_RE.test(nome);
}

export function caminhoDoBackup(nome: string): string | null {
  return nomeValido(nome) ? path.join(BACKUP_DIR, nome) : null;
}

function info(nome: string): BackupInfo {
  const st = statSync(path.join(BACKUP_DIR, nome));
  return {
    nome,
    origem: nome.endsWith('-auto.sqlite') ? 'auto' : 'manual',
    tamanho: st.size,
    criado_em: st.mtime.toISOString(),
  };
}

/** Mais recente primeiro. */
export function listar(): BackupInfo[] {
  let arquivos: string[];
  try {
    arquivos = readdirSync(BACKUP_DIR);
  } catch {
    return [];
  }
  return arquivos
    .filter(nomeValido)
    .map(info)
    .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
}

export function statusDoBanco() {
  let tamanho = 0;
  try {
    tamanho = statSync(DATABASE_PATH).size;
  } catch {
    /* ignora */
  }
  return { arquivo: path.basename(DATABASE_PATH), tamanho };
}

function carimbo(d = new Date()): string {
  const p = (n: number, t = 2) => String(n).padStart(t, '0');
  return (
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-` +
    `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  );
}

function rotacionar() {
  const automaticos = listar().filter((b) => b.origem === 'auto');
  for (const antigo of automaticos.slice(MANTER)) {
    try {
      unlinkSync(path.join(BACKUP_DIR, antigo.nome));
    } catch {
      /* ignora: tenta de novo no próximo ciclo */
    }
  }
}

let emAndamento: Promise<BackupInfo> | null = null;

export function criarBackup(origem: Origem): Promise<BackupInfo> {
  if (emAndamento) return emAndamento;
  emAndamento = (async () => {
    mkdirSync(BACKUP_DIR, { recursive: true });
    const nome = `force-${carimbo()}-${origem}.sqlite`;
    const destino = path.join(BACKUP_DIR, nome);
    const temporario = `${destino}.tmp`;
    try {
      await sqlite.backup(temporario);
      renameSync(temporario, destino); // só aparece na lista quando está completo
    } catch (err) {
      try {
        unlinkSync(temporario);
      } catch {
        /* ignora */
      }
      throw err;
    }
    if (origem === 'auto') rotacionar();
    return info(nome);
  })().finally(() => {
    emAndamento = null;
  });
  return emAndamento;
}

/** Checa a cada 10 min; se o último backup passou do intervalo, cria um. */
export function iniciarAgendadorBackup() {
  if (INTERVALO_HORAS <= 0) {
    console.log('Backup automático desligado (BACKUP_INTERVALO_HORAS=0)');
    return;
  }
  const intervaloMs = INTERVALO_HORAS * 3_600_000;

  const verificar = () => {
    const ultimo = listar()[0];
    const vencido = !ultimo || Date.now() - new Date(ultimo.criado_em).getTime() >= intervaloMs;
    if (!vencido) return;
    criarBackup('auto')
      .then((b) => console.log(`Backup automático criado: ${b.nome}`))
      .catch((err) => console.error('Falha no backup automático:', err));
  };

  setTimeout(verificar, 5_000).unref();
  setInterval(verificar, 600_000).unref();
  console.log(`Backup automático a cada ${INTERVALO_HORAS}h em ${BACKUP_DIR} (mantém ${MANTER})`);
}
