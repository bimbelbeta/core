import { tryoutAttempt, tryoutSubtest } from "@bimbelbeta/db/schema/tryout";
import { createSelectSchema } from "drizzle-orm/arktype";

export const TryoutSubtestSchema = createSelectSchema(tryoutSubtest)
	.pick("tryoutId", "name", "description", "duration", "questionOrder", "order", "scoringMap")
	.merge({ id: "number", questionCount: "number" });

export const TryoutAttemptBaseSchema = createSelectSchema(tryoutAttempt)
	.pick(
		"userId",
		"tryoutId",
		"attemptNumber",
		"startedAt",
		"deadline",
		"completedAt",
		"breakEndsAt",
		"status",
		"score",
		"submittedImageUrl",
		"isRevoked",
		"usedCredit",
	)
	.merge({
		id: "number",
		startedAt: "Date",
		deadline: "Date",
		completedAt: "Date | null",
		breakEndsAt: "Date | null",
		score: "number | null",
	});
