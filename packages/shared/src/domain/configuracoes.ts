/**
 * @module @force/shared/domain/configuracoes
 *
 * Regras de negócio que o dono pode ajustar em Configurações → Regras.
 * Aqui ficam os **padrões**, os limites aceitos e a validação (usada pela
 * API ao salvar e pela tela para avisar antes). Sem dependências externas.
 */
import {
  DOT_ATENCAO_ANOS,
  DOT_VENCIDO_ANOS,
  LIXEIRA_ANTIGA_DIAS,
  SULCO_ATENCAO_MM,
  SULCO_CRITICO_MM,
} from './pneu-limites.js';

export type ConfigRegras = {
  sulco_critico_mm: number;
  sulco_atencao_mm: number;
  dot_atencao_anos: number;
  dot_vencido_anos: number;
  /** Quantos dias antes do prazo o evento entra em "vencendo". */
  evento_vencendo_dias: number;
  lixeira_antiga_dias: number;
  fuso_horario: string;
  /** 0 desliga o backup automático. */
  backup_intervalo_horas: number;
  backup_manter: number;
  /** Por quantos dias a trilha de auditoria é mantida. 0 = nunca apagar. */
  auditoria_retencao_dias: number;
  /** Tamanho mínimo das senhas escolhidas pelas pessoas. */
  senha_tamanho_minimo: number;
  /** A sessão cai após tantos minutos sem uso. 0 = só expira no limite absoluto (SESSAO_HORAS). */
  sessao_inativa_minutos: number;
  /** Por quantas horas vale a senha provisória gerada pelo administrador. */
  senha_provisoria_horas: number;
};

export type ChaveConfig = keyof ConfigRegras;

export const CONFIG_PADRAO: ConfigRegras = {
  sulco_critico_mm: SULCO_CRITICO_MM,
  sulco_atencao_mm: SULCO_ATENCAO_MM,
  dot_atencao_anos: DOT_ATENCAO_ANOS,
  dot_vencido_anos: DOT_VENCIDO_ANOS,
  evento_vencendo_dias: 7,
  lixeira_antiga_dias: LIXEIRA_ANTIGA_DIAS,
  fuso_horario: 'America/Sao_Paulo',
  backup_intervalo_horas: 24,
  backup_manter: 14,
  auditoria_retencao_dias: 365,
  senha_tamanho_minimo: 10,
  sessao_inativa_minutos: 120,
  senha_provisoria_horas: 72,
};

export const CHAVES_CONFIG = Object.keys(CONFIG_PADRAO) as ChaveConfig[];

type MetaNumerica = { min: number; max: number; inteiro: boolean };

const LIMITES: Record<Exclude<ChaveConfig, 'fuso_horario'>, MetaNumerica> = {
  sulco_critico_mm: { min: 0.5, max: 10, inteiro: false },
  sulco_atencao_mm: { min: 1, max: 20, inteiro: false },
  dot_atencao_anos: { min: 1, max: 15, inteiro: false },
  dot_vencido_anos: { min: 1, max: 20, inteiro: false },
  evento_vencendo_dias: { min: 1, max: 60, inteiro: true },
  lixeira_antiga_dias: { min: 1, max: 365, inteiro: true },
  backup_intervalo_horas: { min: 0, max: 720, inteiro: true },
  backup_manter: { min: 1, max: 200, inteiro: true },
  auditoria_retencao_dias: { min: 0, max: 3650, inteiro: true },
  senha_tamanho_minimo: { min: 8, max: 64, inteiro: true },
  sessao_inativa_minutos: { min: 0, max: 1440, inteiro: true },
  senha_provisoria_horas: { min: 1, max: 720, inteiro: true },
};

export function limitesDaConfig(chave: Exclude<ChaveConfig, 'fuso_horario'>): MetaNumerica {
  return LIMITES[chave];
}

export function fusoValido(fuso: unknown): fuso is string {
  if (typeof fuso !== 'string' || !fuso) return false;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: fuso });
    return true;
  } catch {
    return false;
  }
}

export type ErrosConfig = Partial<Record<ChaveConfig, string>>;

/** Valida um conjunto (parcial ou completo) de valores. `{}` = tudo certo. */
export function validarConfig(entrada: Partial<Record<ChaveConfig, unknown>>): ErrosConfig {
  const erros: ErrosConfig = {};

  for (const chave of Object.keys(entrada) as ChaveConfig[]) {
    if (!(chave in CONFIG_PADRAO)) continue;
    const v = entrada[chave];
    if (chave === 'fuso_horario') {
      if (!fusoValido(v)) erros.fuso_horario = 'Fuso horário inválido';
      continue;
    }
    const lim = LIMITES[chave];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      erros[chave] = 'Informe um número';
    } else if (v < lim.min || v > lim.max) {
      erros[chave] = `Use um valor entre ${lim.min} e ${lim.max}`;
    } else if (lim.inteiro && !Number.isInteger(v)) {
      erros[chave] = 'Use um número inteiro';
    }
  }

  const c = entrada as Partial<ConfigRegras>;
  if (!erros.sulco_critico_mm && !erros.sulco_atencao_mm &&
      c.sulco_critico_mm !== undefined && c.sulco_atencao_mm !== undefined &&
      c.sulco_critico_mm >= c.sulco_atencao_mm) {
    erros.sulco_atencao_mm = 'O limite de atenção deve ser maior que o crítico';
  }
  if (!erros.dot_atencao_anos && !erros.dot_vencido_anos &&
      c.dot_atencao_anos !== undefined && c.dot_vencido_anos !== undefined &&
      c.dot_atencao_anos >= c.dot_vencido_anos) {
    erros.dot_vencido_anos = 'O DOT vencido deve ser maior que o de atenção';
  }
  return erros;
}

/** Frase que o usuário digita para confirmar alterações sensíveis. */
export const FRASE_CONFIRMACAO = 'confirmo e estou ciente das minhas alterações';

function normalizarFrase(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Compara sem diferenciar maiúsculas, acentos ou espaços repetidos. */
export function fraseConfere(texto: string | null | undefined): boolean {
  return !!texto && normalizarFrase(texto) === normalizarFrase(FRASE_CONFIRMACAO);
}

/** Chaves que exigem digitar a frase de confirmação para serem alteradas. */
export const CHAVES_COM_CONFIRMACAO: ChaveConfig[] = ['lixeira_antiga_dias'];
