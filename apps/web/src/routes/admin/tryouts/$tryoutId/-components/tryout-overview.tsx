import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { AdminStatusLabel } from "@/components/admin/admin-status";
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
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";

export function TryoutTitle({ tryoutId }: { tryoutId: number }) {
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const tryout = data?.tryout;

	return (
		<div className="flex items-start gap-2">
			<Button variant="ghost" size="icon-xs" aria-label="Kembali ke tryout" render={<Link to="/admin/tryouts" />}>
				<ArrowLeftIcon />
			</Button>
			{tryout ? (
				<div className="flex min-w-0 flex-col gap-1">
					<Typography variant="title" weight="bold">
						{tryout.title}
					</Typography>
					<div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
						<AdminStatusLabel status={tryout.status} />
						<Badge variant="outline">{SUBJECT_CATEGORY_LABELS[tryout.category]}</Badge>
						<span>
							{tryout.startsAt && tryout.endsAt
								? `${formatDateMedium(new Date(tryout.startsAt))} – ${formatDateMedium(new Date(tryout.endsAt))}`
								: "Tidak dijadwalkan"}
						</span>
					</div>
				</div>
			) : (
				<div aria-hidden className="flex flex-col gap-1">
					<div className="flex h-6.25 items-center">
						<Skeleton className="h-5.5 w-48" />
					</div>
					<div className="flex h-5.5 items-center">
						<Skeleton className="h-3.5 w-56" />
					</div>
				</div>
			)}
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
