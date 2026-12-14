ALTER TABLE "app"."user" DROP CONSTRAINT "user_name_key";--> statement-breakpoint
ALTER TABLE "app"."user" ADD COLUMN "username" text;--> statement-breakpoint
ALTER TABLE "app"."user" ADD CONSTRAINT "user_username_key" UNIQUE("username");--> statement-breakpoint
UPDATE "app"."user" AS "u" SET "username" = lower(btrim("u"."name")) FROM (SELECT DISTINCT ON (lower(btrim("name"))) "id" FROM "app"."user" WHERE btrim("name") ~ '^[a-zA-Z0-9 ]{3,30}$' AND EXISTS (SELECT 1 FROM "app"."account" WHERE "account"."user_id" = "user"."id" AND "account"."provider_id" = 'credential') ORDER BY lower(btrim("name")), "name" = lower(btrim("name")) DESC, "created_at", "id") AS "claimed" WHERE "u"."id" = "claimed"."id";
