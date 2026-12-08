import type { Session } from "@/context";
import type { AttemptRow, SubtestAttemptRow, SubtestRow, TryoutRow } from "@/features/tryout/repository";

export function makeUser(overrides: Partial<Session["user"]> = {}): Session["user"] {
	const id = overrides.id ?? "user-1";
	const now = new Date();
	return {
		id,
		name: id,
		email: `${id}@example.com`,
		emailVerified: false,
		image: null,
		createdAt: now,
		updatedAt: now,
		role: "user",
		isPremium: false,
		premiumExpiresAt: null,
		tryoutCredits: 1,
		targetUniversityId: null,
		targetStudyProgramId: null,
		...overrides,
	};
}

export function makeSession(userOverrides: Partial<Session["user"]> = {}): Session {
	const user = makeUser(userOverrides);
	const now = new Date();
	return {
		session: {
			id: `session-${user.id}`,
			token: `token-${user.id}`,
			userId: user.id,
			expiresAt: new Date("2100-01-01"),
			createdAt: now,
			updatedAt: now,
			ipAddress: null,
			userAgent: null,
		},
		user,
	};
}

export function makeSubtest(overrides: Partial<SubtestRow> = {}): SubtestRow {
	return {
		id: 1,
		tryoutId: 1,
		name: "First",
		description: null,
		duration: 30,
		questionOrder: "sequential",
		order: 1,
		scoringMap: null,
		...overrides,
	};
}

export function makeTryout(overrides: Partial<TryoutRow> = {}): TryoutRow {
	return {
		id: 1,
		title: "Tryout",
		description: null,
		passingGrade: 600,
		category: "utbk",
		status: "published",
		startsAt: null,
		endsAt: null,
		createdAt: null,
		updatedAt: null,
		...overrides,
	};
}

export function makeAttemptRow(overrides: Partial<AttemptRow> = {}): AttemptRow {
	return {
		id: 8,
		userId: "user-1",
		tryoutId: 1,
		attemptNumber: 1,
		startedAt: new Date(),
		deadline: new Date("2100-01-01"),
		completedAt: null,
		breakEndsAt: null,
		status: "ongoing",
		score: null,
		submittedImageUrl: null,
		isRevoked: false,
		usedCredit: false,
		usedAccessCode: false,
		accessCodeId: null,
		...overrides,
	};
}

export function makeSubtestAttempt(overrides: Partial<SubtestAttemptRow> = {}): SubtestAttemptRow {
	return {
		id: 5,
		tryoutAttemptId: 8,
		subtestId: 1,
		startedAt: new Date(),
		completedAt: null,
		deadline: new Date("2100-01-01"),
		status: "ongoing",
		score: null,
		autoSubmitted: false,
		...overrides,
	};
}
