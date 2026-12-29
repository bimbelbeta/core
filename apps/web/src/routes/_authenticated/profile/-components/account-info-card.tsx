import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useState } from "react";
import { InlineError } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { EditProfileDialog } from "./edit-profile-dialog";

export function AccountInfoCard({ className }: { className?: string }) {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const { isPending } = useQuery(orpc.userSettings.findTarget.queryOptions());
	const [isEditOpen, setIsEditOpen] = useState(false);
	const createdAt = session?.user.createdAt;

	return (
		<section className={className}>
			<div className="mb-4 flex min-h-9 items-center justify-between gap-4">
				<Typography variant="section" as="h2">
					Informasi akun
				</Typography>
				<Button
					variant="outline"
					size="sm"
					className="shrink-0"
					disabled={isPending}
					onClick={() => setIsEditOpen(true)}
				>
					<PencilSimpleIcon />
					Ubah profil
				</Button>
			</div>

			<Card variant="panel">
				<dl className="divide-y">
					<InfoRow label="Nama lengkap">{session?.user.name}</InfoRow>
					<InfoRow label="Email">{session?.user.email}</InfoRow>
					<InfoRow label="Username">{session?.user.username || "-"}</InfoRow>
					<InfoRow label="Target PTN">
						<TargetValue />
					</InfoRow>
					<InfoRow label="Tanggal bergabung">{createdAt ? formatDateMedium(new Date(createdAt)) : "-"}</InfoRow>
				</dl>
			</Card>

			<EditProfileDialog open={isEditOpen} onOpenChange={setIsEditOpen} />
		</section>
	);
}

function TargetValue() {
	const { data, isPending, isLoadingError, refetch } = useQuery(orpc.userSettings.findTarget.queryOptions());

	if (isLoadingError) return <InlineError onRetry={refetch} />;
	if (isPending) {
		return (
			<div className="flex items-center gap-3">
				<Skeleton className="size-10 shrink-0" />
				<div className="min-w-0 flex-1">
					<Skeleton className="my-0.5 h-4 w-48 max-w-full" />
					<Skeleton className="mt-1.5 h-3.5 w-36 max-w-full" />
				</div>
			</div>
		);
	}
	if (!data?.studyProgram || !data.university) return "Belum dipilih";

	return (
		<div className="flex items-start gap-3">
			<UniversityLogo logo={data.university.logo} />
			<div className="min-w-0">
				{data.studyProgram.name}
				<Typography variant="caption" className="mt-0.5">
					{data.university.name}
				</Typography>
			</div>
		</div>
	);
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:gap-4">
			<Typography as="dt" tone="muted" className="shrink-0 sm:w-40">
				{label}
			</Typography>
			<dd className="min-w-0 flex-1 text-sm wrap-anywhere">{children}</dd>
		</div>
	);
}
