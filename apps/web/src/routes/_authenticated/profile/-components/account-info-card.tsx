import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useState } from "react";
import { InlineError } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { TargetSelectionDialog } from "../../-components/target-selection-dialog";
import { EditProfileDialog } from "./edit-profile-dialog";

export function AccountInfoCard({ className }: { className?: string }) {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const [isEditOpen, setIsEditOpen] = useState(false);
	const createdAt = session?.user.createdAt;

	return (
		<Card className={className}>
			<div className="flex items-center justify-between border-b border-neutral-200 py-1.5">
				<Typography variant="title" as="h2" weight="bold">
					Informasi akun
				</Typography>
				<Button variant="link" size="none" onClick={() => setIsEditOpen(true)}>
					Ubah
				</Button>
			</div>

			<dl className="divide-y divide-neutral-200">
				<InfoRow label="Nama lengkap">{session?.user.name}</InfoRow>
				<InfoRow label="Email">{session?.user.email}</InfoRow>
				<InfoRow label="Username">{session?.user.username || "-"}</InfoRow>
				<TargetRow />
				<InfoRow label="Tanggal bergabung">{createdAt ? formatDateMedium(new Date(createdAt)) : "-"}</InfoRow>
			</dl>

			<EditProfileDialog open={isEditOpen} onOpenChange={setIsEditOpen} />
		</Card>
	);
}

function TargetRow() {
	const [isTargetOpen, setIsTargetOpen] = useState(false);
	const { data, isPending, isLoadingError, refetch } = useQuery(orpc.userSettings.findTarget.queryOptions());
	const target =
		data?.studyProgram && data.university ? `${data.studyProgram.name}, ${data.university.name}` : "Belum dipilih";

	return (
		<InfoRow label="Target jurusan">
			<span className="flex flex-wrap items-center gap-x-3 gap-y-1">
				{isLoadingError ? (
					<InlineError onRetry={refetch} />
				) : (
					<>
						{isPending ? <Skeleton className="h-5 w-48" /> : target}
						<Button variant="link" size="none" onClick={() => setIsTargetOpen(true)}>
							{data?.studyProgram ? "Ganti" : "Pilih target"}
						</Button>
					</>
				)}
			</span>
			<TargetSelectionDialog open={isTargetOpen} onOpenChange={setIsTargetOpen} />
		</InfoRow>
	);
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-0.75 py-3 md:flex-row md:items-center md:py-3.5">
			<dt className="shrink-0 text-xs text-neutral-700 md:w-37.5">{label}</dt>
			<dd className="min-w-0 text-sm wrap-break-word">{children}</dd>
		</div>
	);
}
