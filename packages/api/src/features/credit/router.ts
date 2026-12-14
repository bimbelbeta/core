import { authedImplementer } from "@/lib/router-definition";
import { creditService } from "./service";

const authed = authedImplementer;

const balance = authed.credit.balance.handler(async ({ context }) =>
	creditService.getCreditBalance(context.session.user),
);

const packages = authed.credit.packages.handler(async ({ input }) => creditService.getCreditPackages(input));

export const creditRouter = {
	balance,
	packages,
};
