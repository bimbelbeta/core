import type { Session } from "@/context";

function makeUser(overrides: Partial<Session["user"]> = {}): Session["user"] {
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
