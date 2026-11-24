CREATE TABLE `sincronizacoes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`origem` text NOT NULL,
	`iniciado_em` text NOT NULL,
	`concluido_em` text,
	`sucesso` integer DEFAULT false NOT NULL,
	`resumo` text,
	`erro` text
);
--> statement-breakpoint
CREATE TABLE `itens_ausentes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entidade` text NOT NULL,
	`codigo` text NOT NULL,
	`estado` text DEFAULT 'pendente' NOT NULL,
	`detectado_em` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `itens_ausentes_entidade_codigo_unico` ON `itens_ausentes` (`entidade`,`codigo`);
--> statement-breakpoint
CREATE TABLE `mudancas_pendentes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entidade` text NOT NULL,
	`codigo` text NOT NULL,
	`campo` text NOT NULL,
	`valor_atual` text NOT NULL,
	`valor_novo` text NOT NULL,
	`origem` text NOT NULL,
	`estado` text DEFAULT 'pendente' NOT NULL,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	`atualizado_em` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `mudancas_pendentes_entidade_codigo_campo_unico` ON `mudancas_pendentes` (`entidade`,`codigo`,`campo`);
