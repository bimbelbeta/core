import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";

const ATTEMPT_PATH = /^\/tryout\/(?:results|review)\/(\d+)/;
const TRYOUT_PATH = /^\/tryout\/(?:daftar-subtes\/)?(\d+)/;

function parseId(match: RegExpExecArray | null) {
	const id = Number(match?.[1]);
	return Number.isInteger(id) && id > 0 ? id : null;
}

export function useTryoutRouteLevel(pathname: string) {
	const attemptId = parseId(ATTEMPT_PATH.exec(pathname));
	const tryoutId = attemptId === null ? parseId(TRYOUT_PATH.exec(pathname)) : null;

	const result = useQuery({
		...orpc.tryout.result.queryOptions({ input: { attemptId: attemptId ?? 0 } }),
		enabled: attemptId !== null,
		retry: false,
		meta: { skipErrorToast: true },
	});
	const list = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100 } }),
		enabled: tryoutId !== null,
		retry: false,
		meta: { skipErrorToast: true },
	});

	const listedCategory =
		tryoutId !== null ? list.data?.items.find((item) => item.id === tryoutId)?.category : undefined;
	const category = result.data?.tryout.category ?? listedCategory;
	if (category === undefined) return undefined;
	return category === "utbk" ? "utbk" : "tka";
}
