import { isDefinedError } from "@orpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Outlet, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PremiumGateModal } from "@/components/premium/premium-gate-modal";
import { BackButton } from "@/components/shared/back-button";
import { NextButton } from "@/components/shared/next-button";
import { Container } from "@/components/ui/container";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export const Route = createFileRoute("/_authenticated/classes/$subjectId/$contentId")({
	component: RouteComponent,
});

type LessonTab = "video" | "notes" | "latihan-soal";

const ALL_LESSON_TABS = [
	{ value: "video", label: "Video Materi", to: "/classes/$subjectId/$contentId/video", key: "video" },
	{ value: "notes", label: "Catatan Materi", to: "/classes/$subjectId/$contentId/notes", key: "note" },
	{
		value: "latihan-soal",
		label: "Latihan Soal",
		to: "/classes/$subjectId/$contentId/latihan-soal",
		key: "practiceQuestions",
	},
] as const;

function resolveLessonNavigation(
	currentTab: LessonTab,
	data?: { video: unknown; note: unknown; practiceQuestions: unknown },
) {
	const lessonTabs = data ? ALL_LESSON_TABS.filter((tab) => Boolean(data[tab.key])) : ALL_LESSON_TABS;
	const currentIndex = lessonTabs.findIndex((tab) => tab.value === currentTab);
	const nextTab = currentIndex >= 0 ? (lessonTabs[currentIndex + 1]?.to ?? null) : null;
	return { lessonTabs, nextTab };
}

function RouteComponent() {
	const { subjectId, contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const navigate = useNavigate();
	const matchRoute = useMatchRoute();
	const [premiumModalDismissed, setPremiumModalDismissed] = useState(false);

	const content = useQuery(orpc.subject.findContent.queryOptions({ input: { contentId } }));

	useTrackContentView(contentId, Boolean(content.data));

	const isForbiddenError = isDefinedError(content.error) && content.error.code === "FORBIDDEN";
	const showPremiumModal = isForbiddenError && !premiumModalDismissed;

	const handlePremiumModalClose = () => {
		setPremiumModalDismissed(true);
		void navigate({ to: "/classes/$subjectId", params: { subjectId } });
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

	return (
		<Container variant="sheet">
			<div className="flex items-center justify-between">
				<BackButton appearance="outline" to="/classes/$subjectId" params={{ subjectId }} />
				{nextTab && <NextButton to={nextTab} params={params} />}
			</div>

			<Tabs
				value={currentTab}
				onValueChange={(value) => {
					const target = lessonTabs.find((tab) => tab.value === value);
					if (target) {
						void navigate({ to: target.to, params });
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
