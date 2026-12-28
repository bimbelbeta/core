import { contract } from "@bimbelbeta/contract";
import { implement } from "@orpc/server";
import type { Implementer, ImplementerInternalWithMiddlewares } from "@orpc/server";
import type { Context } from "@/context";
import { DomainError } from "@/lib/domain-error";

// Annotated so the built declarations name the contract: written out in full it exceeds TypeScript's limit (TS7056).
export const bareImplementer: Implementer<typeof contract, Context, Context> = implement(contract).$context<Context>();

export const domainErrorMiddleware = bareImplementer.middleware(async function translateDomainError({ next, errors }) {
	try {
		return await next();
	} catch (error) {
		if (error instanceof DomainError) {
			const { cause } = error;
			throw error.message ? errors[error.code]({ message: error.message, cause }) : errors[error.code]({ cause });
		}
		throw error;
	}
});

export const baseImplementer: ImplementerInternalWithMiddlewares<typeof contract, Context, Context> =
	bareImplementer.use(domainErrorMiddleware);
