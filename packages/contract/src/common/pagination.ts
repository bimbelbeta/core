import { type } from "arktype";

export const PaginationInputSchema = type({
	"after?": "string",
	"before?": "string",
	"limit?": "number.integer >= 1",
});

export const PageInfoSchema = type({
	hasNextPage: "boolean",
	hasPreviousPage: "boolean",
	startCursor: "string | null",
	endCursor: "string | null",
	"totalCount?": "number",
});

export type PageInfo = typeof PageInfoSchema.infer;
