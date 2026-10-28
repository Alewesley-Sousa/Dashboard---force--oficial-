ALTER TABLE `pneus` ADD `eixo` text;--> statement-breakpoint
ALTER TABLE `pneus` ADD `lado` text;--> statement-breakpoint
CREATE INDEX `idx_pneus_eixo` ON `pneus` (`eixo`);--> statement-breakpoint
CREATE INDEX `idx_pneus_lado` ON `pneus` (`lado`);