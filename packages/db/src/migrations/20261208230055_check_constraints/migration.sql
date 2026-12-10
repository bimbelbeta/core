UPDATE "app"."transaction" SET "failure_code" = NULL WHERE "status" = 'success' AND "failure_code" IS NOT NULL;--> statement-breakpoint
UPDATE "app"."transaction" SET "paid_at" = "updated_at" WHERE "status" = 'success' AND "paid_at" IS NULL;--> statement-breakpoint
UPDATE "app"."transaction" SET "failure_code" = 'unknown' WHERE "status" = 'failed' AND "failure_code" IS NULL;--> statement-breakpoint
UPDATE "app"."product" SET "credits" = 0 WHERE "variant" = 'credits' AND "credits" IS NULL;--> statement-breakpoint
UPDATE "app"."product" SET
	"fixed_expiry_month" = CASE WHEN "variant" = 'fixed_date' THEN "fixed_expiry_month" END,
	"fixed_expiry_day" = CASE WHEN "variant" = 'fixed_date' THEN "fixed_expiry_day" END,
	"duration_days" = CASE WHEN "variant" = 'monthly' THEN "duration_days" END,
	"credits" = CASE WHEN "variant" = 'credits' THEN "credits" END;--> statement-breakpoint
UPDATE "app"."tryout_user_answer" SET "selected_choice_ids" = NULL, "essay_answer" = NULL WHERE "selected_choice_id" IS NOT NULL;--> statement-breakpoint
UPDATE "app"."tryout_user_answer" SET "essay_answer" = NULL WHERE "selected_choice_ids" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."credit_transaction" ADD CONSTRAINT "credit_transaction_grant_or_consumption" CHECK ("transaction_id" IS NULL OR "tryout_attempt_id" IS NULL);--> statement-breakpoint
ALTER TABLE "app"."credit_transaction" ADD CONSTRAINT "credit_transaction_grant_adds" CHECK ("transaction_id" IS NULL OR "amount" > 0);--> statement-breakpoint
ALTER TABLE "app"."credit_transaction" ADD CONSTRAINT "credit_transaction_consumption_deducts" CHECK ("tryout_attempt_id" IS NULL OR "amount" < 0);--> statement-breakpoint
ALTER TABLE "app"."product" ADD CONSTRAINT "product_variant_fields" CHECK (CASE "variant"
				WHEN 'fixed_date' THEN "fixed_expiry_month" IS NOT NULL AND "fixed_expiry_day" IS NOT NULL AND "duration_days" IS NULL AND "credits" IS NULL
				WHEN 'monthly' THEN "duration_days" IS NOT NULL AND "fixed_expiry_month" IS NULL AND "fixed_expiry_day" IS NULL AND "credits" IS NULL
				WHEN 'credits' THEN "credits" IS NOT NULL AND "fixed_expiry_month" IS NULL AND "fixed_expiry_day" IS NULL AND "duration_days" IS NULL
			END);--> statement-breakpoint
ALTER TABLE "app"."transaction" ADD CONSTRAINT "transaction_success_is_paid" CHECK ("status" <> 'success' OR ("paid_at" IS NOT NULL AND "failure_code" IS NULL));--> statement-breakpoint
ALTER TABLE "app"."transaction" ADD CONSTRAINT "transaction_failed_has_code" CHECK ("status" <> 'failed' OR "failure_code" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "app"."tryout_user_answer" ADD CONSTRAINT "tryout_user_answer_single_kind" CHECK (num_nonnulls("selected_choice_id", "selected_choice_ids", "essay_answer") <= 1);