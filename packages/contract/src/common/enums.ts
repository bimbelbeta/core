import { type } from "arktype";
import {
	ATTEMPT_STATUS_FILTERS,
	LIVE_ATTEMPT_STATUSES,
	LIVE_FINISHED_HOURS,
	LIVE_IDLE_MINUTES,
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
} from "./constants";
import type {
	AttemptStatusFilter,
	LiveAttemptStatus,
	ProductType,
	ProductVariant,
	QuestionOrder,
	QuestionType,
	StudyProgramCategory,
	SubjectCategory,
	TryoutAttemptStatus,
	TryoutCategory,
	TryoutLevel,
	TryoutStatus,
} from "./constants";

export const SubjectCategorySchema = type.enumerated(...SUBJECT_CATEGORIES);
export const TryoutCategorySchema = type.enumerated(...TRYOUT_CATEGORIES);
export const TryoutLevelSchema = type.enumerated(...TRYOUT_LEVELS);
export const TryoutAttemptStatusSchema = type.enumerated(...TRYOUT_ATTEMPT_STATUSES);
export const QuestionOrderSchema = type.enumerated(...QUESTION_ORDERS);
export const TryoutStatusSchema = type.enumerated(...TRYOUT_STATUSES);
export const AttemptStatusFilterSchema = type.enumerated(...ATTEMPT_STATUS_FILTERS);
export const LiveAttemptStatusSchema = type.enumerated(...LIVE_ATTEMPT_STATUSES);
export const QuestionTypeSchema = type.enumerated(...QUESTION_TYPES);
export const ProductVariantSchema = type.enumerated(...PRODUCT_VARIANTS);
export const ProductTypeSchema = type.enumerated(...PRODUCT_TYPES);
export const StudyProgramCategorySchema = type.enumerated(...STUDY_PROGRAM_CATEGORIES);

export type {
	AttemptStatusFilter,
	LiveAttemptStatus,
	ProductType,
	ProductVariant,
	QuestionOrder,
	QuestionType,
	StudyProgramCategory,
	SubjectCategory,
	TryoutAttemptStatus,
	TryoutCategory,
	TryoutLevel,
	TryoutStatus,
};

export { ATTEMPT_STATUS_FILTERS, LIVE_FINISHED_HOURS, LIVE_IDLE_MINUTES, TRYOUT_STATUSES };
