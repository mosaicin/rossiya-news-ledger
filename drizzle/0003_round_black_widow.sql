CREATE TABLE `feedback` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`articleId` int,
	`body` text NOT NULL,
	`status` varchar(24) NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`reviewedAt` timestamp,
	CONSTRAINT `feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `group_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`groupId` int NOT NULL,
	`userId` int NOT NULL,
	`parentCommentId` int,
	`body` text NOT NULL,
	`approved` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `group_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `group_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`groupId` int NOT NULL,
	`userId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `group_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `group_members_unique` UNIQUE(`groupId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `interest_groups` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`slug` varchar(140) NOT NULL,
	`description` text NOT NULL,
	`createdBy` int NOT NULL,
	`approved` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `interest_groups_id` PRIMARY KEY(`id`),
	CONSTRAINT `interest_groups_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
ALTER TABLE `comments` ADD `parentCommentId` int;--> statement-breakpoint
CREATE INDEX `feedback_status_idx` ON `feedback` (`status`,`createdAt`);--> statement-breakpoint
CREATE INDEX `feedback_article_idx` ON `feedback` (`articleId`);--> statement-breakpoint
CREATE INDEX `group_comments_group_idx` ON `group_comments` (`groupId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `group_comments_parent_idx` ON `group_comments` (`parentCommentId`);--> statement-breakpoint
CREATE INDEX `group_members_group_idx` ON `group_members` (`groupId`);--> statement-breakpoint
CREATE INDEX `interest_groups_approved_idx` ON `interest_groups` (`approved`,`createdAt`);--> statement-breakpoint
CREATE INDEX `comments_parent_idx` ON `comments` (`parentCommentId`);