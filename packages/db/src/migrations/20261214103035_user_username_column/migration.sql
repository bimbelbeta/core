ALTER TABLE "app"."user" DROP CONSTRAINT "user_name_key";--> statement-breakpoint
ALTER TABLE "app"."user" ADD COLUMN "username" text;--> statement-breakpoint
ALTER TABLE "app"."user" ADD COLUMN "display_username" text;--> statement-breakpoint
ALTER TABLE "app"."user" ADD CONSTRAINT "user_username_key" UNIQUE("username");--> statement-breakpoint
UPDATE "app"."user" AS "u" SET "username" = lower(btrim("u"."name")), "display_username" = btrim("u"."name") FROM (SELECT DISTINCT ON (lower(btrim("name"))) "id" FROM "app"."user" WHERE btrim("name") ~ '^[a-zA-Z0-9 ]{3,30}$' ORDER BY lower(btrim("name")), btrim("name") = lower(btrim("name")) DESC, "created_at", "id") AS "claimed" WHERE "u"."id" = "claimed"."id";
