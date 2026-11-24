/**
 * Baixa a planilha do Google Drive como `.xlsx`, usando uma conta de serviço.
 *
 * Fluxo: assina um JWT com a chave da conta → troca por um token de acesso →
 * pede ao Drive o arquivo (exportado como xlsx se for uma planilha nativa do
 * Google, ou baixado como está se já for um .xlsx). O resultado entra no mesmo
 * leitor/importador do envio manual. Sem dependências externas.
 *
 * Configuração (variáveis de ambiente):
 * - `GOOGLE_SHEET_ID`: ID ou URL da planilha.
 * - `GOOGLE_SERVICE_ACCOUNT_FILE`: caminho do JSON da conta de serviço, ou
 * - `GOOGLE_SERVICE_ACCOUNT_JSON`: o conteúdo do JSON (útil em servidores).
 * A planilha precisa estar compartilhada (leitor) com o e-mail da conta.
 */
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { AppError, badRequest } from '../../shared/errors.js';

const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_DRIVE = 'https://www.googleapis.com/drive/v3/files';
const ESCOPO = 'https://www.googleapis.com/auth/drive.readonly';
const MIME_PLANILHA_GOOGLE = 'application/vnd.google-apps.spreadsheet';
const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const TIMEOUT_MS = 30_000;
const TAMANHO_MAX = 20 * 1024 * 1024;

type ContaServico = { client_email: string; private_key: string };

export type StatusGoogle = {
  configurado: boolean;
  /** E-mail com o qual a planilha deve ser compartilhada. */
  conta?: string;
  /** O que falta configurar, quando `configurado` é false. */
  faltando?: string;
};

/** Aceita o ID puro ou a URL completa da planilha. */
export function extrairIdPlanilha(valor: string): string | null {
  const v = valor.trim();
  const dentroDaUrl = v.match(/\/d\/([A-Za-z0-9_-]{10,})/);
  if (dentroDaUrl) return dentroDaUrl[1];
  return /^[A-Za-z0-9_-]{10,}$/.test(v) ? v : null;
}

function lerConta(): ContaServico | null {
  const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const arquivo = process.env.GOOGLE_SERVICE_ACCOUNT_FILE;
  let bruto: string | null = null;
  try {
    if (json?.trim()) bruto = json;
    else if (arquivo?.trim()) bruto = readFileSync(arquivo.trim(), 'utf-8');
  } catch {
    return null;
  }
  if (!bruto) return null;
  try {
    const c = JSON.parse(bruto);
    if (typeof c.client_email === 'string' && typeof c.private_key === 'string') {
      return { client_email: c.client_email, private_key: c.private_key };
    }
  } catch {
    /* JSON inválido */
  }
  return null;
}

export function statusGoogle(): StatusGoogle {
  const conta = lerConta();
  if (!conta) {
    return {
      configurado: false,
      faltando: 'Conta de serviço (GOOGLE_SERVICE_ACCOUNT_FILE ou GOOGLE_SERVICE_ACCOUNT_JSON)',
    };
  }
  if (!extrairIdPlanilha(process.env.GOOGLE_SHEET_ID ?? '')) {
    return { configurado: false, conta: conta.client_email, faltando: 'ID da planilha (GOOGLE_SHEET_ID)' };
  }
  return { configurado: true, conta: conta.client_email };
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString('base64url');

function assinarJwt(conta: ContaServico): string {
  const agora = Math.floor(Date.now() / 1000);
  const cabecalho = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const corpo = b64url(
    JSON.stringify({ iss: conta.client_email, scope: ESCOPO, aud: URL_TOKEN, iat: agora, exp: agora + 3600 }),
  );
  const assinatura = createSign('RSA-SHA256').update(`${cabecalho}.${corpo}`).sign(conta.private_key);
  return `${cabecalho}.${corpo}.${b64url(assinatura)}`;
}

const falhaGoogle = (msg: string) => new AppError(502, 'GOOGLE_INDISPONIVEL', msg);

async function pedir(url: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw falhaGoogle('Não foi possível falar com o Google (sem internet ou tempo esgotado). Tente novamente.');
  }
}

async function obterToken(conta: ContaServico): Promise<string> {
  let assertion: string;
  try {
    assertion = assinarJwt(conta);
  } catch {
    throw badRequest('A chave privada da conta de serviço é inválida. Baixe o JSON de novo no Google Cloud.');
  }
  const res = await pedir(URL_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!res.ok) {
    throw falhaGoogle('O Google recusou a autenticação da conta de serviço. Confira se o JSON é o correto e se a conta está ativa.');
  }
  const { access_token } = (await res.json()) as { access_token?: string };
  if (!access_token) throw falhaGoogle('O Google não devolveu o token de acesso.');
  return access_token;
}

function erroDoDrive(status: number, conta: string): AppError {
  if (status === 403 || status === 404) {
    return badRequest(
      `A conta de serviço não enxerga a planilha. Compartilhe-a (como leitor) com ${conta} e confira o GOOGLE_SHEET_ID.`,
    );
  }
  return falhaGoogle(`O Google Drive respondeu com erro ${status}. Tente novamente em instantes.`);
}

export async function baixarPlanilhaGoogle(): Promise<{ buffer: Buffer; nome: string }> {
  const status = statusGoogle();
  const conta = lerConta();
  const id = extrairIdPlanilha(process.env.GOOGLE_SHEET_ID ?? '');
  if (!status.configurado || !conta || !id) {
    throw badRequest(`Integração com o Google não configurada: falta ${status.faltando ?? 'configuração'}.`);
  }

  const token = await obterToken(conta);
  const auth = { authorization: `Bearer ${token}` };

  const meta = await pedir(`${URL_DRIVE}/${id}?fields=name,mimeType&supportsAllDrives=true`, { headers: auth });
  if (!meta.ok) throw erroDoDrive(meta.status, conta.client_email);
  const { name, mimeType } = (await meta.json()) as { name: string; mimeType: string };

  const nativa = mimeType === MIME_PLANILHA_GOOGLE;
  if (!nativa && mimeType !== MIME_XLSX) {
    throw badRequest('O arquivo do GOOGLE_SHEET_ID não é uma planilha do Google nem um .xlsx.');
  }
  const url = nativa
    ? `${URL_DRIVE}/${id}/export?mimeType=${encodeURIComponent(MIME_XLSX)}`
    : `${URL_DRIVE}/${id}?alt=media&supportsAllDrives=true`;

  const arquivo = await pedir(url, { headers: auth });
  if (!arquivo.ok) {
    if (arquivo.status === 403 && nativa) {
      throw badRequest('O Google recusou a exportação (a planilha pode ser grande demais, limite de cerca de 10 MB).');
    }
    throw erroDoDrive(arquivo.status, conta.client_email);
  }
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  if (buffer.length > TAMANHO_MAX) throw badRequest('A planilha passa de 20 MB.');

  return { buffer, nome: name.toLowerCase().endsWith('.xlsx') ? name : `${name}.xlsx` };
}
