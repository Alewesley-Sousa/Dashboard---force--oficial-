ALTER TABLE `alertas_regras` ADD `mensagem` text;
--> statement-breakpoint
CREATE TABLE `alertas_baixas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`alerta_id` integer NOT NULL,
	`item` text NOT NULL,
	`tipo` text NOT NULL,
	`ate` text,
	`criado_em` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`alerta_id`) REFERENCES `alertas_regras`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `alertas_baixas_alerta_item_unico` ON `alertas_baixas` (`alerta_id`,`item`);
