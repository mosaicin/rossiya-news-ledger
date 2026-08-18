CREATE TABLE `articleViews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`articleId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`fingerprint` varchar(120),
	CONSTRAINT `articleViews_id` PRIMARY KEY(`id`),
	CONSTRAINT `article_views_unique_visit` UNIQUE(`articleId`,`fingerprint`)
);
--> statement-breakpoint
CREATE TABLE `articles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(180) NOT NULL,
	`title` varchar(240) NOT NULL,
	`summary` text NOT NULL,
	`body` text NOT NULL,
	`author` varchar(160) NOT NULL,
	`source` varchar(200),
	`category` varchar(80) NOT NULL,
	`tags` text NOT NULL DEFAULT (''),
	`editorialStatus` varchar(32) NOT NULL DEFAULT 'verified',
	`published` boolean NOT NULL DEFAULT false,
	`publishedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `articles_id` PRIMARY KEY(`id`),
	CONSTRAINT `articles_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`articleId` int NOT NULL,
	`userId` int NOT NULL,
	`body` text NOT NULL,
	`approved` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` varchar(32) NOT NULL DEFAULT 'user';--> statement-breakpoint
CREATE INDEX `article_views_article_idx` ON `articleViews` (`articleId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `articles_published_idx` ON `articles` (`published`,`publishedAt`);--> statement-breakpoint
CREATE INDEX `articles_category_idx` ON `articles` (`category`);--> statement-breakpoint
CREATE INDEX `comments_article_idx` ON `comments` (`articleId`,`createdAt`);