import { SubjectCategorySchema, TryoutStatusSchema } from "@bimbelbeta/contract/common/enums";
import { PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { TryoutsListPage } from "./-components/tryouts-list-page";

const searchSchema = type({
	"...": PaginationInputSchema,
	"search?": "string",
	"category?": SubjectCategorySchema,
	"status?": TryoutStatusSchema,
	/** Opens the page with the create dialog showing. */
	"create?": "boolean",
	"sort?": "'terbaru' | 'terlama'",
});

export const Route = createFileRoute("/admin/tryouts/")({
	staticData: { breadcrumb: "Tryout" },
	component: TryoutsListPage,
	validateSearch: searchSchema,
});
