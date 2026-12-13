CREATE INDEX "idx_tryout_status_starts_at" ON "app"."tryout" ("status","starts_at");--> statement-breakpoint
CREATE INDEX "idx_tryout_status_category_starts_at" ON "app"."tryout" ("status","category","starts_at");--> statement-breakpoint
CREATE INDEX "idx_tryout_attempt_status_deadline" ON "app"."tryout_attempt" ("status","deadline");--> statement-breakpoint
CREATE INDEX "idx_tryout_attempt_user_status_started_at" ON "app"."tryout_attempt" ("user_id","status","started_at");--> statement-breakpoint
CREATE INDEX "idx_tryout_subtest_attempt_attempt_status" ON "app"."tryout_subtest_attempt" ("tryout_attempt_id","status");--> statement-breakpoint
CREATE INDEX "idx_tryout_subtest_question_subtest_order" ON "app"."tryout_subtest_question" ("subtest_id","order");