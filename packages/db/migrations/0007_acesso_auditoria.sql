CREATE TABLE `usuarios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`login` text NOT NULL,
	`nome` text NOT NULL,
	`senha_hash` text NOT NULL,
	`perfil` text DEFAULT 'leitor' NOT NULL,
	`ativo` integer DEFAULT true NOT NULL,
	`trocar_senha` integer DEFAULT false NOT NULL,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	`atualizado_em` text DEFAULT (datetime('now')) NOT NULL,
	`ultimo_login_em` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuarios_login_unique` ON `usuarios` (`login`);
--> statement-breakpoint
CREATE TABLE `sessoes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`token_hash` text NOT NULL,
	`usuario_id` integer NOT NULL,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	`expira_em` text NOT NULL,
	`ip` text,
	`agente` text,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessoes_token_hash_unique` ON `sessoes` (`token_hash`);
--> statement-breakpoint
CREATE INDEX `idx_sessoes_usuario` ON `sessoes` (`usuario_id`);
--> statement-breakpoint
CREATE TABLE `auditoria` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`quando` text DEFAULT (datetime('now')) NOT NULL,
	`usuario_id` integer,
	`usuario_login` text,
	`evento` text NOT NULL,
	`metodo` text,
	`rota` text,
	`caminho` text,
	`status` integer,
	`entidade` text,
	`codigo` text,
	`ip` text,
	`detalhes` text
);
--> statement-breakpoint
CREATE INDEX `idx_auditoria_quando` ON `auditoria` (`quando`);
--> statement-breakpoint
CREATE INDEX `idx_auditoria_usuario` ON `auditoria` (`usuario_login`);
