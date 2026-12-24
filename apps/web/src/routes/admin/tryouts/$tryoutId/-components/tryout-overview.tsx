import type { TryoutStatus } from "@bimbelbeta/contract/common/enums";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { adminStatusLabel } from "@/components/admin/admin-status-labels";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
		<div className="flex items-start gap-2 sm:items-center">
			<Button variant="ghost" size="icon-xs" aria-label="Kembali ke tryout" render={<Link to="/admin/tryouts" />}>
				<ArrowLeftIcon />
			</Button>
			<Typography variant="title" weight="bold">
				{tryout.title}
			</Typography>
			<Badge variant="outline">{SUBJECT_CATEGORY_LABELS[tryout.category]}</Badge>
		</div>
	);
}

export function TryoutHeaderActions({ tryoutId }: { tryoutId: number }) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const tryout = data?.tryout;

	const publishMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({
			onSuccess: () => {
				toast.success("Tryout berhasil diterbitkan");
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.find.queryKey({ input: { id: tryoutId } }) });
			},
			onError: (error) => toast.error(getErrorMessage(error)),
		}),
	);

	if (!tryout || tryout.status === "published") return null;

	if (data.subtests.length === 0) {
		return (
			<AlertDialog>
				<AlertDialogTrigger render={<Button size="xs" />}>Terbitkan tryout</AlertDialogTrigger>
				<AlertDialogContent className="text-left">
					<AlertDialogHeader>
						<AlertDialogTitle>“{tryout.title}” belum bisa diterbitkan</AlertDialogTitle>
					</AlertDialogHeader>
					<AlertDialogBody>
						<AlertDialogDescription>
							Tryout ini belum punya subtest, jadi siswa tidak bisa mengerjakannya. Tambahkan minimal 1 subtest dulu.
						</AlertDialogDescription>
					</AlertDialogBody>
					<AlertDialogFooter>
						<AlertDialogCancel size="xs">Tutup</AlertDialogCancel>
						<AlertDialogAction
							size="xs"
							onClick={() =>
								navigate({
									to: "/admin/tryouts/$tryoutId",
									params: { tryoutId: tryoutId.toString() },
									search: { tab: "subtests" },
								})
							}
						>
							Buka tab subtest
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		);
	}

	return (
		<Button
			size="xs"
			isPending={publishMutation.isPending}
			onClick={() => publishMutation.mutate({ id: tryoutId, status: "published" })}
		>
			Terbitkan tryout
		</Button>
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
				{["Status", "Kategori", "Jumlah subtest", "Jadwal"].map((label) => (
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
