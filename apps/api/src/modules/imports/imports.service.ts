import { parse } from 'csv-parse/sync';
import { eq } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos, pneus, eventos, contratos } from '@force/db/schema';
import {
  AtivoImportSchema,
  SubAtivoImportSchema,
  PneuImportSchema,
  EventoImportSchema,
  derivarTipoPosse,
  normalizarLinha,
} from '@force/shared';
import { ZodError } from 'zod';

export type ResumoImport = {
  criados: number;
  atualizados: number;
  ignorados: number;
  erros: Array<{ linha: number; codigo?: string; erro: string }>;
};

function csvParaObjetos(csv: string): Record<string, string>[] {
  return parse(csv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    relax_column_count: true,       // tolera linhas com colunas a mais/menos
    relax_quotes: true,             // tolera aspas malformadas
  });
}

function descreverErro(err: unknown): string {
  if (err instanceof ZodError) {
    return err.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
  }
  return err instanceof Error ? err.message : String(err);
}

function novoResumo(): ResumoImport {
  return { criados: 0, atualizados: 0, ignorados: 0, erros: [] };
}

/* ---------- ATIVOS ---------- */
export function importarAtivos(csv: string): ResumoImport {
  const linhas = csvParaObjetos(csv);
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'ativo');
    try {
      const dados = AtivoImportSchema.parse(norm);

      const existente = db
        .select({ id: ativos.id })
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
      };

      if (existente) {
        db.update(ativos).set(payload).where(eq(ativos.id, existente.id)).run();
        resumo.atualizados++;
      } else {
        db.insert(ativos).values(payload).run();
        resumo.criados++;
      }
    } catch (err) {
      resumo.erros.push({
        linha: i + 2,
        codigo: (norm as Record<string, unknown>).codigo as string | undefined,
        erro: descreverErro(err),
      });
      resumo.ignorados++;
    }
  }

  return resumo;
}

/* ---------- SUB-ATIVOS ---------- */
export function importarSubAtivos(csv: string): ResumoImport {
  const linhas = csvParaObjetos(csv);
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'sub_ativo');
    try {
      const dados = SubAtivoImportSchema.parse(norm);

      const pai = db
        .select({ id: ativos.id })
        .from(ativos)
        .where(eq(ativos.codigo, dados.ativo_pai))
        .get();

      if (!pai) {
        throw new Error(`ativo_pai "${dados.ativo_pai}" não encontrado`);
      }

      const existente = db
        .select({ id: subAtivos.id })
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
      };

      if (existente) {
        db.update(subAtivos).set(payload).where(eq(subAtivos.id, existente.id)).run();
        resumo.atualizados++;
      } else {
        db.insert(subAtivos).values(payload).run();
        resumo.criados++;
      }
    } catch (err) {
      resumo.erros.push({
        linha: i + 2,
        codigo: (norm as Record<string, unknown>).codigo as string | undefined,
        erro: descreverErro(err),
      });
      resumo.ignorados++;
    }
  }

  return resumo;
}

/* ---------- PNEUS ---------- */
export function importarPneus(csv: string): ResumoImport {
  const linhas = csvParaObjetos(csv);
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'pneu');
    try {
      const dados = PneuImportSchema.parse(norm);

      let ativoPaiId: number | null = null;
      if (dados.ativo_pai && dados.ativo_pai !== '-') {
        const pai = db
          .select({ id: ativos.id })
          .from(ativos)
          .where(eq(ativos.codigo, dados.ativo_pai))
          .get();
        if (!pai) throw new Error(`ativo_pai "${dados.ativo_pai}" não encontrado`);
        ativoPaiId = pai.id;
      }

      const existente = db
        .select({ id: pneus.id })
        .from(pneus)
        .where(eq(pneus.codigo, dados.codigo))
        .get();

      const payload = {
        codigo: dados.codigo,
        ativo_pai_id: ativoPaiId,
        posicao: dados.posicao,
        marca: dados.marca,
        medida: dados.medida,
        dot: dados.dot,
        sulco_atual: dados.sulco_atual,
        data_instalacao: dados.data_instalacao,
        km_instalacao: dados.km_instalacao,
        observacoes: dados.observacoes,
      };

      if (existente) {
        db.update(pneus).set(payload).where(eq(pneus.id, existente.id)).run();
        resumo.atualizados++;
      } else {
        db.insert(pneus).values(payload).run();
        resumo.criados++;
      }
    } catch (err) {
      resumo.erros.push({
        linha: i + 2,
        codigo: (norm as Record<string, unknown>).codigo as string | undefined,
        erro: descreverErro(err),
      });
      resumo.ignorados++;
    }
  }

  return resumo;
}

/* ---------- EVENTOS ---------- */
export function importarEventos(csv: string): ResumoImport {
  const linhas = csvParaObjetos(csv);
  const resumo = novoResumo();

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const norm = normalizarLinha(linha, 'evento');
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
        if (!a) throw new Error(`ativo "${dados.ativo}" não encontrado`);
        ativoId = a.id;
      }
      if (dados.sub_ativo) {
        const s = db
          .select({ id: subAtivos.id })
          .from(subAtivos)
          .where(eq(subAtivos.codigo, dados.sub_ativo))
          .get();
        if (!s) throw new Error(`sub_ativo "${dados.sub_ativo}" não encontrado`);
        subAtivoId = s.id;
      }

      const payload = {
        codigo: dados.codigo ?? null,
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
      }
      db.insert(eventos).values(payload).run();
      resumo.criados++;
    } catch (err) {
      resumo.erros.push({
        linha: i + 2,
        codigo: (norm as Record<string, unknown>).codigo as string | undefined,
        erro: descreverErro(err),
      });
      resumo.ignorados++;
    }
  }

  return resumo;
}