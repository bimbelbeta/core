import type { appRouter } from "@bimbelbeta/api/routers/index";
import { createORPCClient, isDefinedError, ORPCError } from "@orpc/client";
import type { InferClientBodyInputs, InferClientBodyOutputs } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { StandardRPCJsonSerializer } from "@orpc/client/standard";
import type { StandardRPCJsonSerializedMetaItem } from "@orpc/client/standard";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { showErrorToast } from "@/components/ui/toast-trigger";
import { getApiUrl } from "@/lib/api-url";
import { applyDataMode } from "@/lib/data-mode";
import { reportError } from "@/lib/report-error";
import type { ErrorReportContext } from "@/lib/report-error";
import { syncServerClock } from "@/lib/server-clock";

type RpcErrorMeta = {
	rpcMethod: string;
	apiTraceId?: string;
	httpStatus?: number;
};

const rpcCallMetaByContext = new WeakMap<object, RpcErrorMeta>();
const rpcErrorMeta = new WeakMap<object, RpcErrorMeta>();

function getRpcErrorContext(error: unknown, source: "query" | "mutation"): ErrorReportContext {
	const meta = typeof error === "object" && error !== null ? rpcErrorMeta.get(error) : undefined;
	return {
		source,
		rpcMethod: meta?.rpcMethod,
		apiTraceId: meta?.apiTraceId,
		httpStatus: meta?.httpStatus,
	};
}

async function captureRpcError<
	TContext extends Record<PropertyKey, unknown>,
	TOptions extends {
		path: readonly string[];
		context: TContext;
		next: (options: TOptions) => Promise<TResult>;
	},
	TResult,
>(options: TOptions) {
	const callContext = { ...options.context };
	const meta: RpcErrorMeta = { rpcMethod: options.path.join(".") };
	rpcCallMetaByContext.set(callContext, meta);
	try {
		return await options.next({ ...options, context: callContext });
	} catch (error) {
		if (typeof error === "object" && error !== null) {
			rpcErrorMeta.set(error, meta);
		}
		throw error;
	}
}

const serializer = new StandardRPCJsonSerializer();

/**
 * Central QueryClient instance.
 *
 * Note: This is initialized at module scope, which creates init coupling
 * (see initialization_coupling review finding). A lazy-initialization
 * factory pattern would improve testability, but is deferred to avoid
 * breaking changes across 75+ importers.
 */
export const queryClient = new QueryClient({
	mutationCache: new MutationCache({ onError: (error) => reportError(error, getRpcErrorContext(error, "mutation")) }),
	queryCache: new QueryCache({
		onError: (error, query) => {
			if (!isDefinedError(error)) {
				// eslint-disable-next-line no-console -- keep the raw message for debugging, not the toast
				console.error(error);
				reportError(error, getRpcErrorContext(error, "query"));
			}
			// A first load has nothing on screen yet, so its component renders ErrorState instead.
			if (query.state.data === undefined) return;
			if (query.meta?.showsRefreshError) return;
			void showErrorToast("Data gagal diperbarui. Periksa koneksi internet lalu coba lagi.", {
				id: "query-refresh-failed",
				action: {
					label: "Coba lagi",
					onAction: () =>
						queryClient.refetchQueries({ type: "active", predicate: ({ state }) => state.status === "error" }),
				},
			});
		},
	}),
	defaultOptions: {
		queries: {
			retry: (failureCount, error) =>
				typeof window !== "undefined" && failureCount < 2 && !(error instanceof ORPCError && error.status < 500),
			queryKeyHashFn(queryKey) {
				const [json, meta] = serializer.serialize(queryKey);
				return JSON.stringify({ json, meta });
			},
			staleTime: 60 * 1000,
		},
		dehydrate: {
			serializeData(data) {
				const [json, meta] = serializer.serialize(data);
				return { json, meta };
			},
		},
		hydrate: {
			deserializeData(data: { json: unknown; meta: StandardRPCJsonSerializedMetaItem[] }) {
				return serializer.deserialize(data.json, data.meta);
			},
		},
	},
});

const client: RouterClient<typeof appRouter> = createORPCClient(
	new RPCLink({
		url: `${getApiUrl()}/rpc`,
		async fetch(request, init, options) {
			const response = await fetch(request, {
				...init,
				credentials: "include",
			});
			syncServerClock(response.headers);
			const meta = options.context ? rpcCallMetaByContext.get(options.context) : undefined;
			if (meta) {
				const traceId = response.headers.get("x-trace-id");
				if (traceId) meta.apiTraceId = traceId;
				meta.httpStatus = response.status;
			}
			return response;
		},
		interceptors: import.meta.env.DEV
			? [captureRpcError, async (options) => applyDataMode(await options.next(), options.path)]
			: [captureRpcError],
	}),
);

export type BodyInputs = InferClientBodyInputs<typeof client>;
export type BodyOutputs = InferClientBodyOutputs<typeof client>;

export const orpc = createTanstackQueryUtils(client);
