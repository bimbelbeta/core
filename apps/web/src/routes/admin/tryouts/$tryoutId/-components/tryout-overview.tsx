import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminBackLink } from "@/components/admin/admin-page";
import { AdminStatusLabel } from "@/components/admin/admin-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { canPublish } from "../-utils/can-publish";
import { PublishBlockedDialog } from "./publish-blocked-dialog";

function formatPeriod({ startsAt, endsAt }: { startsAt: Date | null; endsAt: Date | null }) {
	if (startsAt && endsAt) return `${formatDateMedium(startsAt)} – ${formatDateMedium(endsAt)}`;
	if (startsAt) return `Mulai ${formatDateMedium(startsAt)}`;
	if (endsAt) return `Sampai ${formatDateMedium(endsAt)}`;
	return "Tidak dijadwalkan";
}

export function TryoutTitle({ tryoutId }: { tryoutId: number }) {
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const tryout = data?.tryout;

	return (
		<>
			<AdminBackLink to="/admin/tryouts">Kembali ke tryout</AdminBackLink>
			{tryout ? (
				<>
					<Typography variant="title" weight="bold">
						{tryout.title}
					</Typography>
					<div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
						<AdminStatusLabel status={tryout.status} />
						<Badge variant="outline">{SUBJECT_CATEGORY_LABELS[tryout.category]}</Badge>
						<span>{formatPeriod(tryout)}</span>
					</div>
				</>
			) : (
				<>
					<div aria-hidden className="flex h-6.25 items-center">
						<Skeleton className="h-5.5 w-48" />
					</div>
					<div aria-hidden className="flex h-5.5 items-center">
						<Skeleton className="h-3.5 w-56" />
					</div>
				</>
			)}
		</>
	);
}

export function TryoutHeaderActions({ tryoutId }: { tryoutId: number }) {
	const [isBlockedOpen, setIsBlockedOpen] = useState(false);
	const queryClient = useQueryClient();
	const { data, refetch } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const tryout = data?.tryout;

	const publishMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({
			onSuccess: () => {
				toast.success("Tryout berhasil diterbitkan");
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });
			},
			onError: async (error) => {
				const { data: latest } = await refetch();
				if (latest && !canPublish(latest.subtests)) setIsBlockedOpen(true);
				else toast.error(getErrorMessage(error));
			},
		}),
	);

	if (!tryout || tryout.status === "published") return null;

	return (
		<>
			<Button
				size="xs"
				isPending={publishMutation.isPending}
				onClick={() => {
					if (canPublish(data.subtests)) publishMutation.mutate({ id: tryoutId, status: "published" });
					else setIsBlockedOpen(true);
				}}
			>
				Terbitkan tryout
			</Button>
			<PublishBlockedDialog tryoutId={tryoutId} open={isBlockedOpen} onOpenChange={setIsBlockedOpen} />
		</>
	);
}
