import type { TryoutStatus } from "@bimbelbeta/contract/common/enums";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { adminStatusLabel } from "@/components/admin/admin-status-labels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const STATUS_DOT: Record<TryoutStatus, string> = {
	draft: "bg-neutral-500",
	published: "bg-green-500",
	archived: "bg-yellow-500",
};

export function TryoutTitle({ tryoutId }: { tryoutId: number }) {
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const tryout = data?.tryout;

	if (!tryout) return <Skeleton className="h-7 w-48" />;

	return (
		<div className="flex flex-wrap items-center gap-3">
			<Button variant="ghost" size="icon-xs" aria-label="Kembali ke tryout" render={<Link to="/admin/tryouts" />}>
				<ArrowLeftIcon />
			</Button>
			<Typography variant="title" weight="bold">
				<span className="uppercase">{tryout.title}</span>
			</Typography>
			<Badge variant="outline">{SUBJECT_CATEGORY_LABELS[tryout.category]}</Badge>
		</div>
	);
}

export function TryoutHeaderActions({
	tryoutId,
	canSave,
	isSaving,
}: {
	tryoutId: number;
	canSave: boolean;
	isSaving: boolean;
}) {
	const queryClient = useQueryClient();
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const tryout = data?.tryout;

	const publishMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({
			onSuccess: () => {
				toast.success("Tryout berhasil dipublikasikan");
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.find.queryKey({ input: { id: tryoutId } }) });
			},
			onError: (error) => toast.error(getErrorMessage(error)),
		}),
	);

	if (!tryout) return null;

	return (
		<>
			<Button
				type="submit"
				form="tryout-settings-form"
				variant="outline"
				size="xs"
				disabled={!canSave}
				isPending={isSaving}
			>
				Simpan perubahan
			</Button>
			{tryout.status !== "published" && (
				<Button
					size="xs"
					isPending={publishMutation.isPending}
					onClick={() => publishMutation.mutate({ id: tryoutId, status: "published" })}
				>
					Terbitkan
				</Button>
			)}
		</>
	);
}

function SummaryItem({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<div className="flex flex-col gap-1.5">
			<dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{label}</dt>
			<dd className="text-foreground flex items-center gap-2 text-sm font-semibold">{children}</dd>
		</div>
	);
}

export function TryoutSummaryCard({ tryoutId }: { tryoutId: number }) {
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const tryout = data?.tryout;
	const subtestCount = data?.subtests.length ?? 0;

	if (!tryout) return null;

	const schedule =
		tryout.startsAt && tryout.endsAt
			? `${formatDateMedium(new Date(tryout.startsAt))} – ${formatDateMedium(new Date(tryout.endsAt))}`
			: "Tidak dijadwalkan";

	return (
		<Card variant="panel">
			<Typography variant="subtitle4">Ringkasan</Typography>
			<dl className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
				<SummaryItem label="Status">
					<span aria-hidden className={cn("size-2 rounded-full", STATUS_DOT[tryout.status])} />
					{adminStatusLabel(tryout.status)}
				</SummaryItem>
				<SummaryItem label="Kategori">{SUBJECT_CATEGORY_LABELS[tryout.category]}</SummaryItem>
				<SummaryItem label="Jumlah subtest">
					<span className="tabular-nums">{subtestCount}</span>
				</SummaryItem>
				<SummaryItem label="Jadwal">{schedule}</SummaryItem>
			</dl>
		</Card>
	);
}

export function TryoutSummaryCardSkeleton() {
	return (
		<Card variant="panel" aria-hidden>
			<Typography variant="subtitle4">Ringkasan</Typography>
			<dl className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
				{["Status", "Kategori", "Jumlah Subtest", "Jadwal"].map((label) => (
					<SummaryItem key={label} label={label}>
						<span className="flex h-5 items-center">
							<Skeleton className="h-3.5 w-20" />
						</span>
					</SummaryItem>
				))}
			</dl>
		</Card>
	);
}
