CREATE TABLE `admins` (
	`id` blob PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password` text NOT NULL,
	`role` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`accessed_at` integer,
	`updated_at` integer,
	`deleted_at` integer,
	CONSTRAINT "admins_id_length" CHECK(length("admins"."id") = 16),
	CONSTRAINT "admins_role_check" CHECK("admins"."role" IN (10, 6340)),
	CONSTRAINT "admins_email_lowercase" CHECK("admins"."email" = lower("admins"."email"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admins_email_unique` ON `admins` (`email`) WHERE "admins"."deleted_at" IS NULL;--> statement-breakpoint
CREATE TABLE `albums` (
	`id` blob PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`accessed_at` integer,
	`updated_at` integer,
	`deleted_at` integer,
	CONSTRAINT "albums_id_length" CHECK(length("albums"."id") = 16),
	CONSTRAINT "albums_code_length" CHECK(length("albums"."code") = 6)
);
--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` blob PRIMARY KEY NOT NULL,
	`session_type` text NOT NULL,
	`session_date` integer NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`email` text NOT NULL,
	`comment` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`accessed_at` integer,
	`updated_at` integer,
	`deleted_at` integer,
	CONSTRAINT "bookings_id_length" CHECK(length("bookings"."id") = 16),
	CONSTRAINT "bookings_session_type_check" CHECK("bookings"."session_type" IN (0, 1, 2, 3, 4))
);
--> statement-breakpoint
CREATE TABLE `images` (
	`id` blob PRIMARY KEY NOT NULL,
	`album_id` blob,
	`size` integer NOT NULL,
	`hash` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`accessed_at` integer,
	`updated_at` integer,
	`deleted_at` integer,
	FOREIGN KEY (`album_id`) REFERENCES `albums`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "images_id_length" CHECK(length("images"."id") = 16),
	CONSTRAINT "images_album_id_length" CHECK(length("images"."album_id") = 16),
	CONSTRAINT "images_size_check" CHECK("images"."size" >= 0)
);
--> statement-breakpoint
CREATE INDEX `images_album_id_idx` ON `images` (`album_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `images_hash_idx` ON `images` (`hash`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` blob PRIMARY KEY NOT NULL,
	`user_id` blob NOT NULL,
	`ip_addr` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "sessions_id_length" CHECK(length("sessions"."id") = 16),
	CONSTRAINT "sessions_admin_id_length" CHECK(length("sessions"."user_id") = 16)
);
--> statement-breakpoint
CREATE INDEX `sessions_admin_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires_at_idx` ON `sessions` (`expires_at`);