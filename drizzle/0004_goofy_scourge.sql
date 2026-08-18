ALTER TABLE `comments` MODIFY COLUMN `approved` boolean NOT NULL DEFAULT false;--> statement-breakpoint
ALTER TABLE `comments` ADD `status` varchar(24) DEFAULT 'pending' NOT NULL;