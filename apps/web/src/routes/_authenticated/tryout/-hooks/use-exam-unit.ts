import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export function useExamUnit() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: parseRouteParamToNumber(rawTryoutId) } }));
	const isTka = data !== undefined && data.category !== "utbk";

	return {
		level: isTka ? ("tka" as const) : ("utbk" as const),
		levelLabel: isTka ? "Tryout TKA" : "Tryout UTBK",
		unit: isTka ? "Mapel TKA" : "Subtest",
		unitLower: isTka ? "mapel TKA" : "subtest",
	};
}
