CREATE TABLE `google_redemptions` (
	`nonce_hash` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_google_redemptions_expiry` ON `google_redemptions` (`expires_at`);--> statement-breakpoint
ALTER TABLE `auth_users` ADD `google_sub` text;--> statement-breakpoint
CREATE UNIQUE INDEX `auth_users_google_sub_unique` ON `auth_users` (`google_sub`);