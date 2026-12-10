import { ArrowLeftIcon, ArrowRightIcon, CalendarBlankIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export const Route = createFileRoute("/_authenticated/tryout/daftar-subtes/$tryoutId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const router = useRouter();
	const queryClient = useQueryClient();

	const { data, isPending } = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100 } }),
		retry: false,
		meta: { skipErrorToast: true },
	});
	const tryout = data?.items.find((item) => item.id === tryoutId);
	const isTka = tryout !== undefined && tryout.category !== "utbk";
	const unit = isTka ? "Mapel TKA" : "Subtes";
	const placeholder = `Rincian ${isTka ? "mapel TKA" : "subtes"} akan segera tersedia di sini.`;

	const startMutation = useMutation(
		orpc.tryout.start.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
				router.navigate({ to: "/tryout/$tryoutId", params: { tryoutId: rawTryoutId } });
			},
		}),
	);

	return (
		<div className="flex flex-col gap-5">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={<Link to="/tryout" search={{ level: isTka ? "tka" : "utbk", tab: "daftar" }} />}
			>
				<ArrowLeftIcon className="size-5" weight="bold" />
				Kembali
			</Button>

			{isPending ? (
				<Skeleton className="h-32 w-full" />
			) : !tryout ? (
				<EmptyState
					icon={<CalendarBlankIcon size={80} />}
					title="Tryout tidak ditemukan"
					desc="Tryout ini belum dibuka atau sudah tidak tersedia."
				/>
			) : (
				<>
					<section className="border-primary-200 flex flex-col gap-4 rounded-2xl border bg-white px-5 py-5 sm:flex-row sm:items-center sm:gap-6 sm:px-7 sm:py-6.5">
						<div className="flex min-w-0 flex-1 flex-col gap-1.5">
							<Typography tone="muted">Daftar {unit}</Typography>
							<Typography variant="display">{tryout.title}</Typography>
							{startMutation.error && <Typography tone="destructive">{startMutation.error.message}</Typography>}
						</div>
						<Button
							className="self-start sm:self-center"
							isPending={startMutation.isPending}
							disabled={!tryout.isOpen || tryout.attemptStatus === "finished" || startMutation.isPending}
							onClick={() => startMutation.mutate({ id: tryoutId })}
						>
							{tryout.attemptStatus === "ongoing" ? "Lanjutkan" : "Mulai"}
							<ArrowRightIcon className="size-5" weight="bold" />
						</Button>
					</section>

					<section className="border-primary-200 overflow-hidden rounded-2xl border bg-white max-sm:hidden">
						<table className="w-full text-left text-sm">
							<thead className="bg-primary-100 text-primary-800 text-xs">
								<tr>
									<th className="w-14 px-5 py-3 font-medium">No</th>
									<th className="px-5 py-3 font-medium">Nama {unit}</th>
									<th className="w-38 px-5 py-3 font-medium">Jumlah Soal</th>
									<th className="w-38 px-5 py-3 font-medium">Durasi</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td colSpan={4} className="text-muted-foreground px-5 py-8 text-center">
										{placeholder}
									</td>
								</tr>
							</tbody>
						</table>
					</section>

					<section className="flex flex-col gap-3 sm:hidden">
						<Typography variant="subtitle2">{unit} yang dikerjakan</Typography>
						<div className="border-primary-200 rounded-2xl border bg-white px-4 py-6 text-center">
							<Typography tone="muted">{placeholder}</Typography>
						</div>
					</section>
				</>
			)}
		</div>
	);
}
