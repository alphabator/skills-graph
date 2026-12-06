CREATE TABLE `activities` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`status` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`outcomes` text DEFAULT '' NOT NULL,
	`link` text,
	`top_priority` integer DEFAULT false NOT NULL,
	`started_date` text,
	`finished_date` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `activity_skills` (
	`activity_id` integer NOT NULL,
	`skill_id` integer NOT NULL,
	`weight` text NOT NULL,
	PRIMARY KEY(`activity_id`, `skill_id`),
	FOREIGN KEY (`activity_id`) REFERENCES `activities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `skills` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`initial_score` integer NOT NULL,
	`top_priority` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "initial_score_range" CHECK("skills"."initial_score" BETWEEN 0 AND 100)
);
