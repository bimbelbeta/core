import { type } from "arktype";

/** Draft text worth comparing. Shorter drafts say too little to match anything. */
export const SimilarQuestionTextSchema = type("20 <= string <= 10000");

/** Safe raster formats allowed for question image uploads (excludes SVG). */
export const ALLOWED_IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"] as const;

export const ImageMimeTypeSchema = type.enumerated(...ALLOWED_IMAGE_MIME_TYPES);
export type ImageMimeType = typeof ImageMimeTypeSchema.infer;
