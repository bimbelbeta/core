import { superAdminImplementer } from "@/lib/router-definition";
import { creditService } from "./service";

const superadmin = superAdminImplementer;

const adjust = superadmin.admin.credit.adjust.handler(async ({ input }) => creditService.adjustCredits(input));

const find = superadmin.admin.credit.find.handler(async ({ input }) => creditService.getUserCreditDetail(input));

export const adminCreditRouter = {
	adjust,
	find,
};
