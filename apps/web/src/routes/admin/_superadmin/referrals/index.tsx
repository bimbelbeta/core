import { PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { ReferralListPage } from "./-components/referral-list-page";
import { ReferralStatusSchema } from "./-utils";

const searchSchema = type({
	"...": PaginationInputSchema,
	"search?": "string",
	status: ReferralStatusSchema.optional(),
});

export const Route = createFileRoute("/admin/_superadmin/referrals/")({
	staticData: { breadcrumb: "Kode referral" },
	component: ReferralListPage,
	validateSearch: searchSchema,
});
