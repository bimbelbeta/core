import { GearIcon, KeyIcon, ListBulletsIcon, UsersIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { TryoutAttemptsTab } from "./-components/tryout-attempts-tab";
import { TryoutHeaderActions, TryoutSummaryCard, TryoutTitle } from "./-components/tryout-overview";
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
	staticData: { breadcrumb: "Detail tryout", breadcrumbParent: { label: "Tryout", to: "/admin/tryouts" } },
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

	const { data, isPending, refetch } = useQuery(
		orpc.admin.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	if (!isPending && !data?.tryout) throw notFound();

	const tryout = data?.tryout;
	const subtests = data?.subtests ?? [];

	const handleTabChange = (value: (typeof TRYOUT_TABS)[number] | null) => {
		if (!value) return;
		navigate({
			to: "/admin/tryouts/$tryoutId",
			params: { tryoutId: rawTryoutId },
			search: { tab: value, subtest: value === "subtests" ? subtest : undefined },
		});
	};

	return (
		<AdminPageRoot className="max-w-none sm:gap-5">
			<AdminPageHeader
				actions={
					tryout && (
						<TryoutHeaderActions
							tryout={tryout}
							canSave={tab === "settings" && settingsState.isDirty && settingsState.canSubmit}
							isSaving={settingsState.isSubmitting}
							onUpdate={() => refetch()}
						/>
					)
				}
			>
				{tryout ? <TryoutTitle tryout={tryout} /> : <Skeleton className="h-7 w-48" />}
			</AdminPageHeader>

			<AdminPageContent className="gap-5">
				{isPending ? (
					<div className="space-y-2">
						<Skeleton className="h-10 w-64" />
						<Skeleton className="h-48 w-full" />
					</div>
				) : (
					<>
						<TryoutSummaryCard tryout={tryout!} subtestCount={subtests.length} />
						<Tabs value={tab} onValueChange={handleTabChange} className="w-full">
							<TabsList variant="pill">
								<TabsTrigger value="settings" variant="pill">
									<GearIcon />
									Pengaturan
								</TabsTrigger>
								<TabsTrigger value="subtests" variant="pill">
									<ListBulletsIcon />
									Subtest
									<span className="text-meta rounded-full bg-neutral-200/80 px-1.5 font-semibold text-neutral-700 tabular-nums group-data-selected/tab:bg-white/25 group-data-selected/tab:text-white">
										{subtests.length}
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
							<Card variant="panel">
								<TabsContent value="settings">
									<TryoutSettingsTab tryout={tryout!} onUpdate={() => refetch()} onFormStateChange={setSettingsState} />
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
