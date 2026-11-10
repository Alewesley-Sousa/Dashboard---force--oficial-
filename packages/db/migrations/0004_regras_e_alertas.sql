CREATE TABLE `alertas_regras` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nome` text NOT NULL,
	`entidade` text NOT NULL,
	`severidade` text NOT NULL,
	`combinador` text NOT NULL,
	`condicoes` text NOT NULL,
	`ativa` integer DEFAULT true NOT NULL,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	`atualizado_em` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `configuracoes` (
	`chave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL,
	`atualizado_em` text DEFAULT (datetime('now')) NOT NULL
);
