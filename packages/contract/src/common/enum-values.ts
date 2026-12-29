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

export const ATTEMPT_STATUS_FILTERS = ["finished", "ongoing"] as const;

export type SubjectCategory = (typeof SUBJECT_CATEGORIES)[number];
export type TryoutCategory = (typeof TRYOUT_CATEGORIES)[number];
export type TryoutLevel = (typeof TRYOUT_LEVELS)[number];
export type TryoutAttemptStatus = (typeof TRYOUT_ATTEMPT_STATUSES)[number];
export type QuestionOrder = (typeof QUESTION_ORDERS)[number];
export type TryoutStatus = (typeof TRYOUT_STATUSES)[number];
export type AttemptStatusFilter = (typeof ATTEMPT_STATUS_FILTERS)[number];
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
