import type { SubjectCategory, TryoutStatus } from "@bimbelbeta/contract/common/enums";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { adminStatusLabel } from "@/components/admin/admin-status-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface TryoutOverviewData {
	id: number;
	title: string;
	category: SubjectCategory;
	status: TryoutStatus;
	startsAt: Date | null;
	endsAt: Date | null;
}

const STATUS_DOT: Record<TryoutStatus, string> = {
	draft: "bg-neutral-500",
	published: "bg-green-500",
	archived: "bg-yellow-500",
};

export function TryoutTitle({ tryout }: { tryout: TryoutOverviewData }) {
	return (
		<div className="flex flex-wrap items-center gap-3">
			<Button variant="ghost" size="icon-xs" aria-label="Kembali ke tryout" render={<Link to="/admin/tryouts" />}>
				<ArrowLeftIcon />
			</Button>
			<Typography variant="title" weight="bold">
				<span className="uppercase">{tryout.title}</span>
			</Typography>
			<span className="text-foreground rounded-full border bg-white px-2 py-0.5 text-xs font-medium">
				{SUBJECT_CATEGORY_LABELS[tryout.category]}
			</span>
		</div>
	);
}

export function TryoutHeaderActions({
	tryout,
	canSave,
	isSaving,
	onUpdate,
}: {
	tryout: TryoutOverviewData;
	canSave: boolean;
	isSaving: boolean;
	onUpdate: () => void;
}) {
	const publishMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({
			onSuccess: () => {
				toast.success("Tryout berhasil dipublikasikan");
				onUpdate();
			},
			onError: (error) => toast.error(error.message),
		}),
	);

	return (
		<>
			<Button
				type="submit"
				form="tryout-settings-form"
				variant="lightBlue"
				size="sm"
				disabled={!canSave}
				isPending={isSaving}
			>
				Simpan Perubahan
			</Button>
			{tryout.status !== "published" && (
				<Button
					variant="brand"
					size="sm"
					isPending={publishMutation.isPending}
					onClick={() => publishMutation.mutate({ id: tryout.id, status: "published" })}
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

export function TryoutSummaryCard({ tryout, subtestCount }: { tryout: TryoutOverviewData; subtestCount: number }) {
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
				<SummaryItem label="Jumlah Subtest">{subtestCount}</SummaryItem>
				<SummaryItem label="Jadwal">{schedule}</SummaryItem>
			</dl>
		</Card>
	);
}
