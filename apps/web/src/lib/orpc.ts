import type { appRouter } from "@bimbelbeta/api/routers/index";
import { createORPCClient, isDefinedError } from "@orpc/client";
import type { InferClientBodyOutputs } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { StandardRPCJsonSerializer } from "@orpc/client/standard";
import type { StandardRPCJsonSerializedMetaItem } from "@orpc/client/standard";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { applyDataMode } from "@/lib/data-mode";

export function getApiUrl() {
	return (
		process.env.SERVER_URL ??
		import.meta.env.VITE_SERVER_URL ??
		(process.env.NODE_ENV === "production" ? "https://api.bimbelbeta.com" : "http://localhost:3001")
	);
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
	queryCache: new QueryCache({
		onError: (error, query) => {
			if (query.meta?.skipErrorToast) return;
			const errorMessage = error.message;
			if (isDefinedError(error)) {
				toast.error(errorMessage, {
					action: {
						label: "Coba lagi",
						onAction: () => queryClient.invalidateQueries({ queryKey: query.queryKey }),
					},
				});
			} else {
				// eslint-disable-next-line no-console -- keep the raw message for debugging, not the toast
				console.error(error);
				toast.error("Gagal memuat data. Periksa koneksi internet dan coba lagi.", {
					action: {
						label: "Coba lagi",
						onAction: () => queryClient.invalidateQueries({ queryKey: query.queryKey }),
					},
				});
			}
		},
	}),
	defaultOptions: {
		queries: {
			retry: false,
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
		fetch(url, options) {
			return fetch(url, {
				...options,
				credentials: "include",
			});
		},
		interceptors: import.meta.env.DEV ? [async (options) => applyDataMode(await options.next(), options.path)] : [],
	}),
);

export type BodyOutputs = InferClientBodyOutputs<typeof client>;

export const orpc = createTanstackQueryUtils(client);
