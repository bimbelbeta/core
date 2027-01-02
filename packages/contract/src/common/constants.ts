import {
	PRODUCT_TYPES,
	PRODUCT_VARIANTS,
	QUESTION_ORDERS,
	QUESTION_TYPES,
	STUDY_PROGRAM_CATEGORIES,
	SUBJECT_CATEGORIES,
	TRYOUT_ATTEMPT_STATUSES,
	TRYOUT_CATEGORIES,
	TRYOUT_LEVELS,
	TRYOUT_STATUSES,
	USER_ROLES,
} from "@bimbelbeta/db/schema/enum-values";

export type Role = (typeof USER_ROLES)[number];

export const ROLES = {
	USER: "user",
	ADMIN: "admin",
	SUPER_ADMIN: "superadmin",
} as const satisfies Record<string, Role>;

export type SubjectCategory = (typeof SUBJECT_CATEGORIES)[number];
export type TryoutCategory = (typeof TRYOUT_CATEGORIES)[number];
export type TryoutLevel = (typeof TRYOUT_LEVELS)[number];
export type TryoutAttemptStatus = (typeof TRYOUT_ATTEMPT_STATUSES)[number];
export type QuestionOrder = (typeof QUESTION_ORDERS)[number];
export type TryoutStatus = (typeof TRYOUT_STATUSES)[number];

export const ATTEMPT_STATUS_FILTERS = ["finished", "ongoing"] as const;
export type AttemptStatusFilter = (typeof ATTEMPT_STATUS_FILTERS)[number];

/** "idle" means no saved activity for LIVE_IDLE_MINUTES; the student may still be reading. */
export const LIVE_ATTEMPT_STATUSES = ["idle", "working", "break", "finished"] as const;
export type LiveAttemptStatus = (typeof LIVE_ATTEMPT_STATUSES)[number];
export const LIVE_IDLE_MINUTES = 5;
export const LIVE_FINISHED_HOURS = 24;

export type QuestionType = (typeof QUESTION_TYPES)[number];
export type ProductVariant = (typeof PRODUCT_VARIANTS)[number];
export type ProductType = (typeof PRODUCT_TYPES)[number];
export type StudyProgramCategory = (typeof STUDY_PROGRAM_CATEGORIES)[number];

export {
	PRODUCT_TYPES,
	PRODUCT_VARIANTS,
	QUESTION_ORDERS,
	QUESTION_TYPES,
	STUDY_PROGRAM_CATEGORIES,
	SUBJECT_CATEGORIES,
	TRYOUT_ATTEMPT_STATUSES,
	TRYOUT_CATEGORIES,
	TRYOUT_LEVELS,
	TRYOUT_STATUSES,
	USER_ROLES,
};
