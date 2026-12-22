import { GearIcon, KeyIcon, ListBulletsIcon, UsersIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import {
	AdminBackLink,
	AdminFieldRow,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminSection,
} from "@/components/admin/admin-page";
import { ErrorState } from "@/components/shared/error-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { TryoutAttemptsTab } from "./-components/tryout-attempts-tab";
import {
	TryoutHeaderActions,
	TryoutSummaryCard,
	TryoutSummaryCardSkeleton,
	TryoutTitle,
} from "./-components/tryout-overview";
import { TryoutSettingsTab } from "./-components/tryout-settings-tab";
import { AccessCodeSection } from "./-components/tryout-settings-tab/access-code-section";
import type { TryoutSettingsFormState } from "./-components/tryout-settings-tab/form-state";
import { TryoutSubtestsTab } from "./-components/tryout-subtests-tab";

const TRYOUT_TABS = ["settings", "subtests", "attempts", "access"] as const;

const searchSchema = type({
	"tab?": type.enumerated(...TRYOUT_TABS),
	"subtest?": "number",
});

export const Route = createFileRoute("/admin/tryouts/$tryoutId/")({
	staticData: { breadcrumb: "Detail Tryout" },
	validateSearch: searchSchema,
	component: TryoutDetailPage,
});

function TryoutDetailPage() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { tab = "settings", subtest } = Route.useSearch();
	const navigate = useNavigate();
	const [settingsState, setSettingsState] = useState<TryoutSettingsFormState>({
		isDirty: false,
		canSubmit: false,
		isSubmitting: false,
	});

	const { data, isPending, isLoadingError, error, refetch } = useQuery(
		orpc.admin.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	if (isLoadingError) {
		return (
			<AdminPageRoot className="max-w-none sm:gap-5">
				<AdminPageHeader>
					<AdminBackLink to="/admin/tryouts">Kembali ke tryout</AdminBackLink>
				</AdminPageHeader>
				<AdminPageContent>
					<ErrorState title="Tryout gagal dimuat" error={error} onRetry={refetch} />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (!isPending && !data?.tryout) throw notFound();

	const tryout = data?.tryout;
	const subtests = data?.subtests ?? [];

	const handleTabChange = (value: (typeof TRYOUT_TABS)[number] | null) => {
		if (!value) return;
		void navigate({
			to: "/admin/tryouts/$tryoutId",
			params: { tryoutId: rawTryoutId },
			search: { tab: value, subtest: value === "subtests" ? subtest : undefined },
		});
	};

	return (
		<AdminPageRoot className="max-w-none sm:gap-5">
			<AdminPageHeader
				actions={
					<TryoutHeaderActions
						tryoutId={tryoutId}
						canSave={tab === "settings" && settingsState.isDirty && settingsState.canSubmit}
						isSaving={settingsState.isSubmitting}
					/>
				}
			>
				<TryoutTitle tryoutId={tryoutId} />
			</AdminPageHeader>

			<AdminPageContent className="gap-5">
				{isPending || !tryout ? (
					<>
						<TryoutSummaryCardSkeleton />
						<Tabs value={tab} className="w-full">
							<TryoutTabsList />
						</Tabs>
						<Card variant="panel" aria-hidden>
							<AdminSection
								title="Pengaturan tryout"
								description="Kelola informasi dasar, klasifikasi, dan jadwal tryout"
							>
								<div className="flex flex-col gap-4">
									{["Judul", "Kategori", "Deskripsi", "Status", "Periode tryout"].map((label) => (
										<AdminFieldRow key={label} label={label}>
											<Skeleton className={label === "Deskripsi" ? "h-20 w-full" : "h-9 w-full"} />
										</AdminFieldRow>
									))}
								</div>
							</AdminSection>
						</Card>
					</>
				) : (
					<>
						<TryoutSummaryCard tryoutId={tryoutId} />
						<Tabs value={tab} onValueChange={handleTabChange} className="w-full">
							<TryoutTabsList subtestCount={subtests.length} />
							<Card variant="panel">
								<TabsContent value="settings">
									<TryoutSettingsTab tryout={tryout} onUpdate={() => refetch()} onFormStateChange={setSettingsState} />
								</TabsContent>
								<TabsContent value="subtests">
									<TryoutSubtestsTab tryoutId={tryoutId} subtests={subtests} onUpdate={() => refetch()} />
								</TabsContent>
								<TabsContent value="attempts">
									<TryoutAttemptsTab subtests={subtests} />
								</TabsContent>
								<TabsContent value="access">
									<AccessCodeSection tryoutId={tryoutId} />
								</TabsContent>
							</Card>
						</Tabs>
					</>
				)}
			</AdminPageContent>
		</AdminPageRoot>
	);
}

function TryoutTabsList({ subtestCount }: { subtestCount?: number }) {
	return (
		<TabsList variant="pill">
			<TabsTrigger value="settings" variant="pill">
				<GearIcon />
				Pengaturan
			</TabsTrigger>
			<TabsTrigger value="subtests" variant="pill">
				<ListBulletsIcon />
				Subtest
				<span className="text-meta rounded-full bg-neutral-200/80 px-1.5 font-semibold text-neutral-700 tabular-nums group-data-selected/tab:bg-white/25 group-data-selected/tab:text-white">
					{subtestCount ?? "–"}
				</span>
			</TabsTrigger>
			<TabsTrigger value="attempts" variant="pill">
				<UsersIcon />
				Percobaan
			</TabsTrigger>
			<TabsTrigger value="access" variant="pill">
				<KeyIcon />
				Kode akses
			</TabsTrigger>
		</TabsList>
	);
}
