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
} from "@bimbelbeta/db/schema/enum-values";
import { type } from "arktype";

export const SubjectCategorySchema = type.enumerated(...SUBJECT_CATEGORIES);
export type SubjectCategory = typeof SubjectCategorySchema.infer;

export const TryoutCategorySchema = type.enumerated(...TRYOUT_CATEGORIES);
export type TryoutCategory = typeof TryoutCategorySchema.infer;

export const TryoutLevelSchema = type.enumerated(...TRYOUT_LEVELS);
export type TryoutLevel = typeof TryoutLevelSchema.infer;

export const TryoutAttemptStatusSchema = type.enumerated(...TRYOUT_ATTEMPT_STATUSES);
export type TryoutAttemptStatus = typeof TryoutAttemptStatusSchema.infer;

export const QuestionOrderSchema = type.enumerated(...QUESTION_ORDERS);
export type QuestionOrder = typeof QuestionOrderSchema.infer;

export const TryoutStatusSchema = type.enumerated(...TRYOUT_STATUSES);

export const ATTEMPT_STATUS_FILTERS = ["finished", "ongoing"] as const;
export const AttemptStatusFilterSchema = type.enumerated(...ATTEMPT_STATUS_FILTERS);
export type AttemptStatusFilter = typeof AttemptStatusFilterSchema.infer;

/** "idle" means no saved activity for LIVE_IDLE_MINUTES; the student may still be reading. */
export const LiveAttemptStatusSchema = type.enumerated("idle", "working", "break", "finished");
export type LiveAttemptStatus = typeof LiveAttemptStatusSchema.infer;
export const LIVE_IDLE_MINUTES = 5;
export const LIVE_FINISHED_HOURS = 24;

export type TryoutStatus = typeof TryoutStatusSchema.infer;

export const QuestionTypeSchema = type.enumerated(...QUESTION_TYPES);
export type QuestionType = typeof QuestionTypeSchema.infer;

export const ProductVariantSchema = type.enumerated(...PRODUCT_VARIANTS);
export type ProductVariant = typeof ProductVariantSchema.infer;

export const ProductTypeSchema = type.enumerated(...PRODUCT_TYPES);
export type ProductType = typeof ProductTypeSchema.infer;

export const StudyProgramCategorySchema = type.enumerated(...STUDY_PROGRAM_CATEGORIES);
export type StudyProgramCategory = typeof StudyProgramCategorySchema.infer;

export { TRYOUT_STATUSES };
