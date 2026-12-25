import { SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { isDefinedError } from "@orpc/client";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { type } from "arktype";
import { useEffect, useState } from "react";
import { PremiumGateModal } from "@/components/premium/premium-gate-modal";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

type ContentSearch = {
	from?: "dashboard";
	category?: SubjectCategory;
};

const validateSearch = (search: Record<string, unknown>): ContentSearch => {
	const parsedCategory = SubjectCategorySchema(search.category);
	return {
		from: search.from === "dashboard" ? "dashboard" : undefined,
		category: parsedCategory instanceof type.errors ? undefined : parsedCategory,
	};
};

export const Route = createFileRoute("/_authenticated/classes/$subjectId/$contentId")({
	validateSearch,
	component: RouteComponent,
});

type LessonTab = "video" | "notes" | "latihan-soal";

const ALL_LESSON_TABS = [
	{
		value: "video",
		label: "Video materi",
		to: "/classes/$subjectId/$contentId/video",
		key: "video",
		available: "hasVideo",
	},
	{
		value: "notes",
		label: "Catatan materi",
		to: "/classes/$subjectId/$contentId/notes",
		key: "note",
		available: "hasNote",
	},
	{
		value: "latihan-soal",
		label: "Latihan soal",
		to: "/classes/$subjectId/$contentId/latihan-soal",
		key: "practiceQuestions",
		available: "hasPracticeQuestions",
	},
] as const;

function resolveLessonNavigation(
	currentTab: LessonTab,
	data?: { video: unknown; note: unknown; practiceQuestions: unknown },
) {
	const lessonTabs = data
		? ALL_LESSON_TABS.filter((tab) => tab.value === currentTab || Boolean(data[tab.key]))
		: ALL_LESSON_TABS;
	const currentIndex = lessonTabs.findIndex((tab) => tab.value === currentTab);
	const nextTab = currentIndex >= 0 ? (lessonTabs[currentIndex + 1]?.to ?? null) : null;
	return { lessonTabs, nextTab };
}

function RouteComponent() {
	const { subjectId, contentId: rawContentId } = Route.useParams();
	const { from, category } = Route.useSearch();
	const contentId = parseRouteParamToNumber(rawContentId);
	const navigate = useNavigate();
	const matchRoute = useMatchRoute();
	const [premiumModalDismissed, setPremiumModalDismissed] = useState(false);

	const content = useQuery(orpc.subject.findContent.queryOptions({ input: { contentId } }));

	useTrackContentView(contentId, Boolean(content.data));

	const isForbiddenError = isDefinedError(content.error) && content.error.code === "FORBIDDEN";
	const showPremiumModal = isForbiddenError && !premiumModalDismissed;
	const backToDashboard = from === "dashboard";
	const subjectSearch = category ? { category } : undefined;
	const preservedSearch = from || category ? { from, category } : undefined;

	const handlePremiumModalClose = () => {
		setPremiumModalDismissed(true);
		if (backToDashboard) {
			void navigate({ to: "/dashboard" });
			return;
		}
		void navigate({ to: "/classes/$subjectId", params: { subjectId }, search: subjectSearch });
	};

	if (isForbiddenError) {
		return (
			<Container variant="sheet">
				<PremiumGateModal isOpen={showPremiumModal} onClose={handlePremiumModalClose} contentType="content" />
			</Container>
		);
	}

	const params = { subjectId, contentId: rawContentId };
	const currentTab: LessonTab = matchRoute({ to: "/classes/$subjectId/$contentId/latihan-soal", params })
		? "latihan-soal"
		: matchRoute({ to: "/classes/$subjectId/$contentId/notes", params })
			? "notes"
			: "video";

	const { lessonTabs, nextTab } = resolveLessonNavigation(currentTab, content.data);
	const nextContent = content.data?.nextContent;
	const nextContentTab = nextContent && ALL_LESSON_TABS.find((tab) => nextContent[tab.available]);

	return (
		<Container variant="sheet">
			<div className="flex items-center justify-between">
				{backToDashboard ? (
					<Button variant="outline-secondary" render={<Link to="/dashboard" />}>
						<ArrowLeftIcon weight="bold" />
						Kembali
					</Button>
				) : (
					<Button
						variant="outline-secondary"
						render={<Link to="/classes/$subjectId" params={{ subjectId }} search={subjectSearch} />}
					>
						<ArrowLeftIcon weight="bold" />
						Kembali
					</Button>
				)}
				{!nextTab && nextContentTab && (
					<Button
						render={
							<Link
								to={nextContentTab.to}
								params={{ subjectId, contentId: nextContent.id.toString() }}
								search={preservedSearch}
							/>
						}
					>
						Materi berikutnya
						<ArrowRightIcon weight="bold" />
					</Button>
				)}
				{nextTab && (
					<Button render={<Link to={nextTab} params={params} search={preservedSearch} replace />}>
						Selanjutnya
						<ArrowRightIcon weight="bold" />
					</Button>
				)}
			</div>

			<Tabs
				value={currentTab}
				onValueChange={(value) => {
					const target = lessonTabs.find((tab) => tab.value === value);
					if (target) {
						void navigate({ to: target.to, params, search: preservedSearch, replace: true });
					}
				}}
			>
				{lessonTabs.length > 1 && (
					<TabsList className="mb-4">
						{lessonTabs.map((tab) => (
							<TabsTrigger key={tab.value} value={tab.value}>
								{tab.label}
							</TabsTrigger>
						))}
					</TabsList>
				)}
				<TabsContent value={currentTab}>
					<Outlet />
				</TabsContent>
			</Tabs>
		</Container>
	);
}

function useTrackContentView(contentId: number, enabled: boolean) {
	const queryClient = useQueryClient();
	const { mutate } = useMutation(orpc.subject.trackView.mutationOptions());

	useEffect(() => {
		if (!enabled) return;
		const storageKey = `tracking_content_${contentId}`;
		const lastTracked = sessionStorage.getItem(storageKey);
		const now = Date.now();
		const DEBOUNCE_MS = 2000;

		if (!lastTracked || now - Number(lastTracked) > DEBOUNCE_MS) {
			mutate(
				{ contentId },
				{
					onSuccess: () => {
						sessionStorage.setItem(storageKey, now.toString());
						void queryClient.invalidateQueries({
							queryKey: orpc.subject.listRecentViews.key(),
						});
					},
				},
			);
		}
	}, [enabled, contentId, queryClient, mutate]);
}
