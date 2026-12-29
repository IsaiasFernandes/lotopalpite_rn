CREATE TABLE `concurso` (
	`loteria` text NOT NULL,
	`numero` integer NOT NULL,
	`data` text NOT NULL,
	`dezenas` text NOT NULL,
	`acumulou` integer NOT NULL,
	`premiacoesJson` text NOT NULL,
	`proximoNumero` integer,
	`proximaData` text,
	`proximaEstimativaCentavos` integer,
	PRIMARY KEY(`loteria`, `numero`)
);
--> statement-breakpoint
CREATE INDEX `index_concurso_loteria` ON `concurso` (`loteria`);--> statement-breakpoint
CREATE TABLE `jogo_salvo` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loteria` text NOT NULL,
	`titulo` text NOT NULL,
	`origem` text NOT NULL,
	`dezenas` text NOT NULL,
	`apostas` text NOT NULL,
	`primeiroConcurso` integer NOT NULL,
	`quantidadeDeConcursos` integer NOT NULL,
	`criadoEmEpochMs` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `index_jogo_salvo_loteria` ON `jogo_salvo` (`loteria`);