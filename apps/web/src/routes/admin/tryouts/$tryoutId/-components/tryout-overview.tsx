import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AdminBackLink } from "@/components/admin/admin-page";
import { AdminStatusLabel } from "@/components/admin/admin-status";
import { ActionError } from "@/components/ui/action-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { canPublish } from "../-utils/can-publish";
import { usePublishCheck } from "../../-hooks/use-publish-check";
import { PublishBlockedDialog } from "./publish-blocked-dialog";
import { PublishWarningsDialog } from "./publish-warnings-dialog";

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
					<Typography variant="page" className="wrap-anywhere">
						{tryout.title}
					</Typography>
					<div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
						<AdminStatusLabel status={tryout.status} />
						<Badge variant="outline">{SUBJECT_CATEGORY_LABELS[tryout.category]}</Badge>
						<span className="tabular-nums">{formatPeriod(tryout)}</span>
					</div>
				</>
			) : (
				<>
					<div aria-hidden className="flex h-6.25 items-center">
						<Skeleton className="h-5.5 w-48 max-w-full" />
					</div>
					<div aria-hidden className="flex h-5.5 items-center">
						<Skeleton className="h-3.5 w-56 max-w-full" />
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
	const { confirmPublish, isChecking, review } = usePublishCheck(tryoutId);

	const publishMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({
			onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() }),
			onError: async () => {
				const { data: latest } = await refetch();
				if (latest && !canPublish(latest.subtests)) setIsBlockedOpen(true);
			},
		}),
	);

	const publishAfterCheck = async (options?: Parameters<typeof confirmPublish>[0]) => {
		if (await confirmPublish(options)) publishMutation.mutate({ id: tryoutId, status: "published" });
	};

	const { question, fromPublishCheck } = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const isFixingRef = useRef(false);
	const checkAgain = useEffectEvent(() => {
		if (tryout?.status !== "published") void publishAfterCheck({ asksWhenReady: true });
	});
	useEffect(() => {
		if (question !== undefined) {
			if (fromPublishCheck) isFixingRef.current = true;
		} else if (isFixingRef.current) {
			isFixingRef.current = false;
			checkAgain();
		}
	}, [question, fromPublishCheck]);

	if (!tryout || tryout.status === "published") return null;

	return (
		<>
			<ActionError error={isBlockedOpen ? null : publishMutation.error} />
			<Button
				size="xs"
				isPending={isChecking || publishMutation.isPending}
				onClick={() => {
					if (canPublish(data.subtests)) void publishAfterCheck();
					else setIsBlockedOpen(true);
				}}
			>
				Terbitkan tryout
			</Button>
			<PublishWarningsDialog tryoutId={tryoutId} review={review} isRetrying={isChecking} />
			<PublishBlockedDialog
				tryoutId={tryoutId}
				open={isBlockedOpen}
				onOpenChange={(open) => {
					if (!open) publishMutation.reset();
					setIsBlockedOpen(open);
				}}
			/>
		</>
	);
}
