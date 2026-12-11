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
		navigate({ to: "/classes/$subjectId", params: { subjectId } });
	};

	if (isForbiddenError) {
		return (
			<Container variant="sheet">
				<PremiumGateModal isOpen={showPremiumModal} onClose={handlePremiumModalClose} contentType="content" />
			</Container>
		);
	}

	const params = { subjectId, contentId: rawContentId };
	const currentTab = matchRoute({ to: "/classes/$subjectId/$contentId/latihan-soal", params })
		? "latihan-soal"
		: matchRoute({ to: "/classes/$subjectId/$contentId/notes", params })
			? "notes"
			: "video";

	const hasVideo = !content.data || Boolean(content.data.video);
	const hasNote = !content.data || Boolean(content.data.note);
	const hasPracticeQuestions = !content.data || Boolean(content.data.practiceQuestions);

	const lessonTabs = [
		...(hasVideo
			? [{ value: "video" as const, label: "Video Materi", to: "/classes/$subjectId/$contentId/video" as const }]
			: []),
		...(hasNote
			? [{ value: "notes" as const, label: "Catatan Materi", to: "/classes/$subjectId/$contentId/notes" as const }]
			: []),
		...(hasPracticeQuestions
			? [
					{
						value: "latihan-soal" as const,
						label: "Latihan Soal",
						to: "/classes/$subjectId/$contentId/latihan-soal" as const,
					},
				]
			: []),
	];

	const nextTab =
		currentTab === "video"
			? hasNote
				? "/classes/$subjectId/$contentId/notes"
				: hasPracticeQuestions
					? "/classes/$subjectId/$contentId/latihan-soal"
					: null
			: currentTab === "notes" && hasPracticeQuestions
				? "/classes/$subjectId/$contentId/latihan-soal"
				: null;

	return (
		<Container variant="sheet">
			<div className="flex justify-between">
				<BackButton to="/classes/$subjectId" params={{ subjectId }} />
				{nextTab && <NextButton to={nextTab} params={params} />}
			</div>

			<Tabs
				value={currentTab}
				onValueChange={(value) => {
					const target = lessonTabs.find((tab) => tab.value === value);
					if (target) {
						navigate({ to: target.to, params });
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
						queryClient.invalidateQueries({
							queryKey: orpc.subject.listRecentViews.key(),
						});
					},
				},
			);
		}
	}, [enabled, contentId, queryClient, mutate]);
}
