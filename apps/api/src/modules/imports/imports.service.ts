import { parse } from 'csv-parse/sync';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos, pneus, eventos, contratos } from '@force/db/schema';
import { parsearPosicao, juntarPosicao } from '@force/shared';
import {
  AtivoImportSchema,
  SubAtivoImportSchema,
  PneuImportSchema,
  EventoImportSchema,
  derivarTipoPosse,
  normalizarLinha,
  linhaSoComCodigo,
} from '@force/shared';
import { ZodError } from 'zod';
import type { LinhaCrua } from './leitor-planilha.js';
import { badRequest } from '../../shared/errors.js';
import { aplicarRigidez, type OrigemSync } from '../sincronizacao/rigidez.js';

export type ResumoImport = {
  criados: number;
  atualizados: number;
  ignorados: number;
  erros: Array<{ linha: number; codigo?: string; erro: string }>;
};

function novoResumo(): ResumoImport {
  return { criados: 0, atualizados: 0, ignorados: 0, erros: [] };
}

function descreverErro(err: unknown): string {
  if (err instanceof ZodError) {
    return err.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
  }
  return err instanceof Error ? err.message : String(err);
}

/**
 * Converte uma string (JSON com __linhas, ou CSV cru) em array de linhas.
 * Compatível com o formato usado pelos endpoints individuais.
 */
function obterLinhas(conteudo: string): LinhaCrua[] {
  const t = conteudo.trim();

  if (t.startsWith('{') && t.includes('"__linhas"')) {
    try {
      const obj = JSON.parse(t);
      if (Array.isArray(obj.__linhas)) return obj.__linhas as LinhaCrua[];
    } catch {
      // cai no parse de CSV abaixo
    }
  }

  try {
    return parse(conteudo, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
      relax_quotes: true,
    });
  } catch {
    throw badRequest('Não foi possível ler o CSV. Verifique o formato do arquivo.');
  }
}

/* ============================================================
   FUNÇÕES DE LINHAS (usadas pelos endpoints individuais e pelo /tudo)
   ============================================================ */

export function importarAtivosDeLinhas(linhas: LinhaCrua[], origem: OrigemSync = 'manual'): ResumoImport {
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'ativo');

    if (linhaSoComCodigo(norm)) {
      resumo.ignorados++;
      continue;
    }

    const codigo = ((norm as Record<string, unknown>).codigo ?? '').toString().trim();
    if (!codigo) continue;

    try {
      const dados = AtivoImportSchema.parse(norm);

      const existente = db
        .select()
        .from(ativos)
        .where(eq(ativos.codigo, dados.codigo))
        .get();

      const tipo_posse = derivarTipoPosse(dados.codigo);

      if (dados.contrato && dados.contrato !== '-') {
        db.insert(contratos)
          .values({ sigla: dados.contrato, nome: dados.contrato })
          .onConflictDoNothing({ target: contratos.sigla })
          .run();
      }

      const payload = {
        codigo: dados.codigo,
        placa: dados.placa,
        contrato: dados.contrato,
        chassi: dados.chassi,
        tipo: dados.tipo,
        marca: dados.marca,
        modelo: dados.modelo,
        ano: dados.ano,
        titular: dados.titular,
        status: dados.status,
        tipo_posse,
        classe: dados.classe ?? 'ND',
        pendencias_abertas: dados.pendencias_abertas,
        link_checklist: dados.link_checklist,
        disponivel: dados.disponivel ?? true,
        excluido_em: null,     // <-- restaura se estava excluído
      };

      if (existente) {
        db.update(ativos).set(aplicarRigidez('ativo', dados.codigo, existente, payload, origem)).where(eq(ativos.id, existente.id)).run();
        resumo.atualizados++;
      } else {
        db.insert(ativos).values(payload).run();
        resumo.criados++;
      }
    } catch (err) {
      resumo.erros.push({ linha: i + 2, codigo, erro: descreverErro(err) });
      resumo.ignorados++;
    }
  }

  return resumo;
}

export function importarSubAtivosDeLinhas(linhas: LinhaCrua[], origem: OrigemSync = 'manual'): ResumoImport {
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'sub_ativo');

    if (linhaSoComCodigo(norm)) {
      resumo.ignorados++;
      continue;
    }

    const codigo = ((norm as Record<string, unknown>).codigo ?? '').toString().trim();
    const ativoPai = ((norm as Record<string, unknown>).ativo_pai ?? '').toString().trim();

    if (!codigo || !ativoPai) continue;

    try {
      const dados = SubAtivoImportSchema.parse(norm);

      const pai = db
        .select({ id: ativos.id })
        .from(ativos)
        .where(eq(ativos.codigo, dados.ativo_pai))
        .get();

      if (!pai) {
        throw new Error(`ativo_pai "${dados.ativo_pai}" não existe na base de ativos`);
      }

      const existente = db
        .select()
        .from(subAtivos)
        .where(eq(subAtivos.codigo, dados.codigo))
        .get();

      const payload = {
        codigo: dados.codigo,
        ativo_pai_id: pai.id,
        tipo: dados.tipo,
        numero_serie: dados.numero_serie,
        marca: dados.marca,
        modelo: dados.modelo,
        status: dados.status,
        observacoes: dados.observacoes,
        classe: dados.classe ?? 'ND',
        disponivel: dados.disponivel ?? true,
      };

      if (existente) {
        db.update(subAtivos).set(aplicarRigidez('sub_ativo', dados.codigo, existente, payload, origem)).where(eq(subAtivos.id, existente.id)).run();
        resumo.atualizados++;
      } else {
        db.insert(subAtivos).values(payload).run();
        resumo.criados++;
      }
    } catch (err) {
      resumo.erros.push({ linha: i + 2, codigo, erro: descreverErro(err) });
      resumo.ignorados++;
    }
  }

  return resumo;
}

export function importarPneusDeLinhas(linhas: LinhaCrua[], origem: OrigemSync = 'manual'): ResumoImport {
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'pneu');

    if (linhaSoComCodigo(norm)) {
      resumo.ignorados++;
      continue;
    }

    const codigo = ((norm as Record<string, unknown>).codigo ?? '').toString().trim();
    if (!codigo) continue;

    try {
      const dados = PneuImportSchema.parse(norm);

      let ativoPaiId: number | null = null;
      if (dados.ativo_pai && dados.ativo_pai !== '-') {
        const pai = db
          .select({ id: ativos.id })
          .from(ativos)
          .where(eq(ativos.codigo, dados.ativo_pai))
          .get();
        if (!pai) throw new Error(`ativo_pai "${dados.ativo_pai}" não existe na base de ativos`);
        ativoPaiId = pai.id;
      }

      const existente = db
        .select()
        .from(pneus)
        .where(eq(pneus.codigo, dados.codigo))
        .get();

      // Parser: separa a posição em eixo + lado
      const posicaoBruta = (dados.posicao ?? '').toString().trim();
      const { eixo, lado } = parsearPosicao(posicaoBruta);
      const posicao = juntarPosicao(eixo, lado);

      const payload = {
        codigo: dados.codigo,
        ativo_pai_id: ativoPaiId,
        eixo: eixo ?? null,
        lado: lado ?? null,
        posicao,
        marca: dados.marca,
        medida: dados.medida,
        dot: dados.dot,
        sulco_atual: dados.sulco_atual,
        data_instalacao: dados.data_instalacao,
        km_instalacao: dados.km_instalacao,
        observacoes: dados.observacoes,
      };

      if (existente) {
        db.update(pneus).set(aplicarRigidez('pneu', dados.codigo, existente, payload, origem)).where(eq(pneus.id, existente.id)).run();
        resumo.atualizados++;
      } else {
        db.insert(pneus).values(payload).run();
        resumo.criados++;
      }
    } catch (err) {
      resumo.erros.push({ linha: i + 2, codigo, erro: descreverErro(err) });
      resumo.ignorados++;
    }
  }

  return resumo;
}

export function importarEventosDeLinhas(linhas: LinhaCrua[]): ResumoImport {
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'evento');

    const dataEvento = ((norm as Record<string, unknown>).data_evento ?? '').toString().trim();
    const descricao = ((norm as Record<string, unknown>).descricao ?? '').toString().trim();
    const codigo = ((norm as Record<string, unknown>).codigo ?? '').toString().trim();

    if (!dataEvento && !descricao) continue;

    try {
      const dados = EventoImportSchema.parse(norm);

      let ativoId: number | null = null;
      let subAtivoId: number | null = null;

      if (dados.ativo) {
        const a = db
          .select({ id: ativos.id })
          .from(ativos)
          .where(eq(ativos.codigo, dados.ativo))
          .get();
        if (!a) throw new Error(`ativo "${dados.ativo}" não existe`);
        ativoId = a.id;
      }

      if (dados.sub_ativo) {
        const s = db
          .select({ id: subAtivos.id })
          .from(subAtivos)
          .where(eq(subAtivos.codigo, dados.sub_ativo))
          .get();
        if (!s) throw new Error(`sub_ativo "${dados.sub_ativo}" não existe`);
        subAtivoId = s.id;
      }

      const payload = {
        codigo: dados.codigo || null,
        data_evento: dados.data_evento,
        ativo_id: ativoId,
        sub_ativo_id: subAtivoId,
        tipo: dados.tipo,
        descricao: dados.descricao,
        diagnostico: dados.diagnostico,
        classe_momento: dados.classe_momento,
        recomendacao: dados.recomendacao,
        prazo: dados.prazo,
        responsavel: dados.responsavel,
        status: dados.status,
        validado_por: dados.validado_por,
        evidencia_link: dados.evidencia_link,
        observacoes: dados.observacoes,
      };

      if (dados.codigo) {
        const existente = db
          .select({ id: eventos.id })
          .from(eventos)
          .where(eq(eventos.codigo, dados.codigo))
          .get();
        if (existente) {
          db.update(eventos).set(payload).where(eq(eventos.id, existente.id)).run();
          resumo.atualizados++;
          continue;
        }
      } else {
        // Sem código, a chave natural evita duplicar o evento ao reimportar
        // a mesma planilha.
        const existente = db
          .select({ id: eventos.id })
          .from(eventos)
          .where(
            and(
              eq(eventos.data_evento, dados.data_evento),
              eq(eventos.tipo, dados.tipo),
              eq(eventos.descricao, dados.descricao),
              ativoId === null ? isNull(eventos.ativo_id) : eq(eventos.ativo_id, ativoId),
              subAtivoId === null
                ? isNull(eventos.sub_ativo_id)
                : eq(eventos.sub_ativo_id, subAtivoId),
            ),
          )
          .get();
        if (existente) {
          db.update(eventos).set(payload).where(eq(eventos.id, existente.id)).run();
          resumo.atualizados++;
          continue;
        }
      }

      db.insert(eventos).values(payload).run();
      resumo.criados++;
    } catch (err) {
      resumo.erros.push({
        linha: i + 2,
        codigo: codigo || dataEvento,
        erro: descreverErro(err),
      });
      resumo.ignorados++;
    }
  }

  return resumo;
}

/* ============================================================
   WRAPPERS para os endpoints individuais

   Cada importação roda numa única transação: ou entra tudo (com os erros
   de linha reportados no resumo), ou nada, e é bem mais rápida do que um
   commit por linha.
   ============================================================ */

export function importarAtivos(csvOuJson: string): ResumoImport {
  const linhas = obterLinhas(csvOuJson);
  return db.transaction(() => importarAtivosDeLinhas(linhas));
}

export function importarSubAtivos(csvOuJson: string): ResumoImport {
  const linhas = obterLinhas(csvOuJson);
  return db.transaction(() => importarSubAtivosDeLinhas(linhas));
}

export function importarPneus(csvOuJson: string): ResumoImport {
  const linhas = obterLinhas(csvOuJson);
  return db.transaction(() => importarPneusDeLinhas(linhas));
}

export function importarEventos(csvOuJson: string): ResumoImport {
  const linhas = obterLinhas(csvOuJson);
  return db.transaction(() => importarEventosDeLinhas(linhas));
}