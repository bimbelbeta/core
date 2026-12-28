import { type } from "arktype";

/** Draft text worth comparing. Shorter drafts say too little to match anything. */
export const SimilarQuestionTextSchema = type("20 <= string <= 10000");
