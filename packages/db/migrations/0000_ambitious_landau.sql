CREATE TABLE `ativos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`codigo` text NOT NULL,
	`placa` text,
	`contrato` text,
	`chassi` text,
	`tipo` text,
	`marca` text,
	`modelo` text,
	`ano` integer,
	`titular` text,
	`status` text,
	`tipo_posse` text,
	`classe` text DEFAULT 'ND',
	`classe_calculada` text,
	`pendencias_abertas` text,
	`link_checklist` text,
	`disponivel` integer DEFAULT true NOT NULL,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	`atualizado_em` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `contratos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sigla` text NOT NULL,
	`nome` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `eventos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`codigo` text,
	`data_evento` text NOT NULL,
	`ativo_id` integer,
	`sub_ativo_id` integer,
	`tipo` text NOT NULL,
	`descricao` text NOT NULL,
	`diagnostico` text,
	`classe_momento` text,
	`recomendacao` text,
	`prazo` text,
	`responsavel` text,
	`status` text,
	`validado_por` text,
	`evidencia_link` text,
	`observacoes` text,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`ativo_id`) REFERENCES `ativos`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sub_ativo_id`) REFERENCES `sub_ativos`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `pneus` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`codigo` text NOT NULL,
	`ativo_pai_id` integer,
	`posicao` text,
	`marca` text,
	`medida` text,
	`dot` text,
	`sulco_atual` text,
	`data_instalacao` text,
	`km_instalacao` integer,
	`observacoes` text,
	FOREIGN KEY (`ativo_pai_id`) REFERENCES `ativos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sub_ativos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`codigo` text NOT NULL,
	`ativo_pai_id` integer NOT NULL,
	`tipo` text,
	`numero_serie` text,
	`marca` text,
	`modelo` text,
	`status` text,
	`observacoes` text,
	`classe` text DEFAULT 'ND',
	`classe_calculada` text,
	`disponivel` integer DEFAULT true NOT NULL,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	`atualizado_em` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`ativo_pai_id`) REFERENCES `ativos`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ativos_codigo_unique` ON `ativos` (`codigo`);--> statement-breakpoint
CREATE INDEX `idx_ativos_contrato` ON `ativos` (`contrato`);--> statement-breakpoint
CREATE INDEX `idx_ativos_classe` ON `ativos` (`classe`);--> statement-breakpoint
CREATE INDEX `idx_ativos_tipo_posse` ON `ativos` (`tipo_posse`);--> statement-breakpoint
CREATE UNIQUE INDEX `contratos_sigla_unique` ON `contratos` (`sigla`);--> statement-breakpoint
CREATE UNIQUE INDEX `eventos_codigo_unique` ON `eventos` (`codigo`);--> statement-breakpoint
CREATE INDEX `idx_eventos_ativo` ON `eventos` (`ativo_id`);--> statement-breakpoint
CREATE INDEX `idx_eventos_sub_ativo` ON `eventos` (`sub_ativo_id`);--> statement-breakpoint
CREATE INDEX `idx_eventos_data` ON `eventos` (`data_evento`);--> statement-breakpoint
CREATE UNIQUE INDEX `pneus_codigo_unique` ON `pneus` (`codigo`);--> statement-breakpoint
CREATE INDEX `idx_pneus_pai` ON `pneus` (`ativo_pai_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `sub_ativos_codigo_unique` ON `sub_ativos` (`codigo`);--> statement-breakpoint
CREATE INDEX `idx_sub_ativos_pai` ON `sub_ativos` (`ativo_pai_id`);