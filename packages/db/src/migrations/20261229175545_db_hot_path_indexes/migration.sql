DROP INDEX "app"."idx_referral_code_code";--> statement-breakpoint
CREATE INDEX "idx_question_content_words" ON "app"."question" USING gin ("content_words");--> statement-breakpoint
CREATE INDEX "idx_question_tags" ON "app"."question" USING gin ("tags");--> statement-breakpoint
CREATE INDEX "idx_transaction_status_paid_at" ON "app"."transaction" ("status","paid_at");--> statement-breakpoint
CREATE INDEX "idx_transaction_pending_expires_at" ON "app"."transaction" ("expires_at") WHERE "status" = 'pending' AND "paid_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_tryout_attempt_official_rank" ON "app"."tryout_attempt" ("tryout_id","score" DESC NULLS LAST,"completed_at","id") WHERE "attempt_number" = 1 AND "status" = 'finished' AND "score" IS NOT NULL AND "is_revoked" = false;--> statement-breakpoint
CREATE INDEX "idx_tryout_subtest_question_question_id" ON "app"."tryout_subtest_question" ("question_id");