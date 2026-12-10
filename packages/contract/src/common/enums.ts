import { questionType } from "@bimbelbeta/db/schema/question";
import { subjectCategoryEnum } from "@bimbelbeta/db/schema/subject";
import { productVariantEnum, typeEnum } from "@bimbelbeta/db/schema/transaction";
import { tryoutCategory, tryoutStatus } from "@bimbelbeta/db/schema/tryout";
import { studyProgramCategory } from "@bimbelbeta/db/schema/university";
import { type } from "arktype";

export const SubjectCategorySchema = type.enumerated(...subjectCategoryEnum.enumValues);
export type SubjectCategory = typeof SubjectCategorySchema.infer;

export const TryoutCategorySchema = type.enumerated(...tryoutCategory.enumValues);
export type TryoutCategory = typeof TryoutCategorySchema.infer;

export const TryoutStatusSchema = type.enumerated(...tryoutStatus.enumValues);
export type TryoutStatus = typeof TryoutStatusSchema.infer;

export const QuestionTypeSchema = type.enumerated(...questionType.enumValues);
export type QuestionType = typeof QuestionTypeSchema.infer;

export const ProductVariantSchema = type.enumerated(...productVariantEnum.enumValues);
export type ProductVariant = typeof ProductVariantSchema.infer;

export const ProductTypeSchema = type.enumerated(...typeEnum.enumValues);
export type ProductType = typeof ProductTypeSchema.infer;

export const StudyProgramCategorySchema = type.enumerated(...studyProgramCategory.enumValues);
export type StudyProgramCategory = typeof StudyProgramCategorySchema.infer;
export const TRYOUT_STATUSES = tryoutStatus.enumValues;
