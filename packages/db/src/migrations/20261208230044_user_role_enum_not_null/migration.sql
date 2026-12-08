UPDATE "app"."user" SET "role" = 'user' WHERE "role" IS NULL OR "role" NOT IN ('user', 'admin', 'superadmin');--> statement-breakpoint
UPDATE "app"."user" SET "tryout_credits" = 0 WHERE "tryout_credits" IS NULL;--> statement-breakpoint
CREATE TYPE "app"."user_role" AS ENUM('user', 'admin', 'superadmin');--> statement-breakpoint
ALTER TABLE "app"."user" ALTER COLUMN "role" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "app"."user" ALTER COLUMN "role" SET DATA TYPE "app"."user_role" USING "role"::"app"."user_role";--> statement-breakpoint
ALTER TABLE "app"."user" ALTER COLUMN "role" SET DEFAULT 'user'::"app"."user_role";--> statement-breakpoint
ALTER TABLE "app"."user" ALTER COLUMN "role" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."user" ALTER COLUMN "tryout_credits" SET NOT NULL;