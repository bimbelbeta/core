import { ATTEMPT_STATUS_FILTERS } from "@bimbelbeta/contract/common/constants";
import type { AttemptStatusFilter } from "@bimbelbeta/contract/common/constants";
import { BroadcastIcon, GearIcon, KeyIcon, ListBulletsIcon, UsersIcon } from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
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
import type { PaginationSearchParams } from "@/lib/search-params";
import {
	parseOptionalBoolean,
	parseOptionalEnum,
	parseOptionalNumber,
	parseOptionalString,
	parsePaginationSearch,
} from "@/lib/search-params";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { TryoutAttemptsTab } from "./-components/tryout-attempts-tab";
import { TryoutLiveTab } from "./-components/tryout-live-tab";
import { TryoutHeaderActions, TryoutTitle } from "./-components/tryout-overview";
import { TryoutSettingsTab } from "./-components/tryout-settings-tab";
import { AccessCodeSection } from "./-components/tryout-settings-tab/access-code-section";
import { TryoutSubtestsTab } from "./-components/tryout-subtests-tab";

const TRYOUT_TABS = ["settings", "subtests", "attempts", "live", "access"] as const;
type TryoutDetailTab = (typeof TRYOUT_TABS)[number];

interface TryoutDetailSearchParams extends PaginationSearchParams {
	tab?: TryoutDetailTab;
	subtest?: number;
	question?: number | "new";
	/** The question was opened from the publish check, so closing it runs the check again. */
	fromPublishCheck?: boolean;
	search?: string;
	status?: AttemptStatusFilter;
	user?: string;
	attempt?: number;
}

export const Route = createFileRoute("/admin/tryouts/$tryoutId/")({
	staticData: { breadcrumb: "Detail tryout", breadcrumbParent: { label: "Tryout", to: "/admin/tryouts" } },
	validateSearch: (rawSearch: Record<string, unknown>): TryoutDetailSearchParams => ({
		...parsePaginationSearch(rawSearch),
		tab: parseOptionalEnum(TRYOUT_TABS, rawSearch.tab),
		subtest: parseOptionalNumber(rawSearch.subtest),
		question: rawSearch.question === "new" ? "new" : parseOptionalNumber(rawSearch.question),
		fromPublishCheck: parseOptionalBoolean(rawSearch.fromPublishCheck),
		search: parseOptionalString(rawSearch.search),
		status: parseOptionalEnum(ATTEMPT_STATUS_FILTERS, rawSearch.status),
		user: parseOptionalString(rawSearch.user),
		attempt: parseOptionalNumber(rawSearch.attempt),
	}),
	remountDeps: ({ params }) => params,
	component: TryoutDetailPage,
});

function TryoutDetailPage() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { tab = "settings", subtest } = Route.useSearch();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const refreshTryouts = () => queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });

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
			<AdminPageHeader actions={<TryoutHeaderActions tryoutId={tryoutId} />}>
				<TryoutTitle tryoutId={tryoutId} />
			</AdminPageHeader>

			<AdminPageContent className="gap-5">
				<Tabs value={tab} onValueChange={handleTabChange} className="w-full">
					<TryoutTabsList subtestCount={data?.subtests.length} />
					<Card variant="panel">
						<TabsContent value="settings">
							{tryout ? <TryoutSettingsTab tryout={tryout} onUpdate={refreshTryouts} /> : <TryoutSettingsSkeleton />}
						</TabsContent>
						<TabsContent value="subtests">
							<TryoutSubtestsTab
								tryoutId={tryoutId}
								subtests={subtests}
								isLoading={isPending}
								onUpdate={refreshTryouts}
							/>
						</TabsContent>
						<TabsContent value="attempts">
							<TryoutAttemptsTab subtests={subtests} />
						</TabsContent>
						<TabsContent value="live">
							<TryoutLiveTab />
						</TabsContent>
						<TabsContent value="access">
							<AccessCodeSection tryoutId={tryoutId} />
						</TabsContent>
					</Card>
				</Tabs>
			</AdminPageContent>
		</AdminPageRoot>
	);
}

function TryoutSettingsSkeleton() {
	return (
		<AdminSection title="Pengaturan tryout" description="Kelola informasi dasar, klasifikasi, dan jadwal tryout">
			<div aria-hidden className="flex flex-col gap-4">
				{["Judul", "Kategori", "Deskripsi", "Status", "Periode tryout"].map((label) => (
					<AdminFieldRow key={label} label={label}>
						<Skeleton className={label === "Deskripsi" ? "h-20 w-full" : "h-9 w-full"} />
					</AdminFieldRow>
				))}
			</div>
		</AdminSection>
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
				<span className="text-meta min-w-5 rounded-full bg-neutral-200/80 px-1.5 text-center font-semibold text-neutral-700 tabular-nums group-data-selected/tab:bg-white/25 group-data-selected/tab:text-white">
					{subtestCount ?? "–"}
				</span>
			</TabsTrigger>
			<TabsTrigger value="attempts" variant="pill">
				<UsersIcon />
				Percobaan
			</TabsTrigger>
			<TabsTrigger value="live" variant="pill">
				<BroadcastIcon />
				Langsung
			</TabsTrigger>
			<TabsTrigger value="access" variant="pill">
				<KeyIcon />
				Kode akses
			</TabsTrigger>
		</TabsList>
	);
}
