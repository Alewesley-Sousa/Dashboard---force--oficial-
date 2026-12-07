import { mkdirSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { DATABASE_PATH, sqlite } from '@force/db/client';
import { obterConfig } from '../configuracoes/configuracoes.service.js';
import { log } from '../../shared/log.js';

/**
 * Backups do banco SQLite.
 *
 * Usa `sqlite.backup()` (API online do SQLite): gera uma cópia consistente
 * com a API rodando, sem precisar parar nada.
 *
 * Intervalo (0 desliga) e quantidade a manter vêm das configurações
 * (Configurações → Regras); as variáveis `BACKUP_INTERVALO_HORAS` e
 * `BACKUP_MANTER` servem de padrão inicial. `BACKUP_DIR` define a pasta
 * (padrão: `<pasta do banco>/backups`).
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

export const BACKUP_DIR = process.env.BACKUP_DIR
  ? path.resolve(process.env.BACKUP_DIR)
  : path.join(path.dirname(DATABASE_PATH), 'backups');

export function configBackup() {
  const c = obterConfig();
  return { intervaloHoras: c.backup_intervalo_horas, manter: c.backup_manter };
}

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
  const { manter } = configBackup();
  const automaticos = listar().filter((b) => b.origem === 'auto');
  for (const antigo of automaticos.slice(manter)) {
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

/**
 * Checa a cada 10 min; se o último backup passou do intervalo configurado,
 * cria um. O intervalo é relido a cada checagem, então mudar na tela vale
 * sem reiniciar a API.
 */
export function iniciarAgendadorBackup() {
  const verificar = () => {
    const { intervaloHoras } = configBackup();
    if (intervaloHoras <= 0) return;
    const ultimo = listar()[0];
    const vencido =
      !ultimo || Date.now() - new Date(ultimo.criado_em).getTime() >= intervaloHoras * 3_600_000;
    if (!vencido) return;
    criarBackup('auto')
      .then((b) => log.info(`Backup automático criado: ${b.nome}`))
      .catch((err) => log.erro('Falha no backup automático', err));
  };

  setTimeout(verificar, 5_000).unref();
  setInterval(verificar, 600_000).unref();
  const { intervaloHoras, manter } = configBackup();
  log.info(
    intervaloHoras > 0
      ? `Backup automático a cada ${intervaloHoras}h em ${BACKUP_DIR} (mantém ${manter})`
      : 'Backup automático desligado (ligue em Configurações → Regras)',
  );
}
