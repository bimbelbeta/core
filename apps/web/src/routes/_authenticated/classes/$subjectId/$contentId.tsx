import { isDefinedError } from "@orpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Outlet, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { PremiumGateModal } from "@/components/premium/premium-gate-modal";
import { BackButton } from "@/components/shared/back-button";
import { NextButton } from "@/components/shared/next-button";
import { Container } from "@/components/ui/container";
import { Tabs, TabsContent } from "@/components/ui/tabs";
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
	const queryClient = useQueryClient();
	const [showPremiumModal, setShowPremiumModal] = useState(false);

	const content = useQuery(orpc.subject.findContent.queryOptions({ input: { contentId } }));

	const trackViewMutation = useMutation(orpc.subject.trackView.mutationOptions());

	const mutateRef = useRef(trackViewMutation.mutate);
	mutateRef.current = trackViewMutation.mutate;

	const isForbiddenError = isDefinedError(content.error) && content.error.code === "FORBIDDEN";

	useEffect(() => {
		if (isForbiddenError) {
			setShowPremiumModal(true);
		}
	}, [isForbiddenError]);

	// Track view when content is viewed
	// Always track to update viewedAt timestamp, even if already tracked in this session
	useEffect(() => {
		if (!content.data) return;

		// Use a debounce mechanism to avoid multiple rapid calls
		const storageKey = `tracking_content_${contentId}`;
		const lastTracked = sessionStorage.getItem(storageKey);
		const now = Date.now();
		const DEBOUNCE_MS = 2000; // Track at most once per 2 seconds per content

		if (!lastTracked || now - Number(lastTracked) > DEBOUNCE_MS) {
			mutateRef.current(
				{ contentId },
				{
					onSuccess: () => {
						// Update last tracked timestamp
						sessionStorage.setItem(storageKey, now.toString());
						queryClient.invalidateQueries({
							queryKey: orpc.subject.listRecentViews.key(),
						});
					},
				},
			);
		}
	}, [content.data, contentId, queryClient.invalidateQueries]);

	const handlePremiumModalClose = () => {
		setShowPremiumModal(false);
		navigate({ to: "/classes/$subjectId", params: { subjectId } });
	};

	if (isForbiddenError) {
		return (
			<Container className="min-h-screen border-x border-neutral-200 bg-white pt-28 sm:gap-6">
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

	return (
		<Container className="min-h-screen border-x border-neutral-200 bg-white pt-28 sm:gap-6">
			<div className="flex justify-between">
				{currentTab === "video" ? (
					<BackButton to="/classes/$subjectId" params={{ subjectId }} />
				) : (
					<BackButton to="/classes/$subjectId/$contentId/video" params={params} />
				)}
				{currentTab === "video" && <NextButton to="/classes/$subjectId/$contentId/notes" params={params} />}
				{currentTab === "notes" && <NextButton to="/classes/$subjectId/$contentId/latihan-soal" params={params} />}
			</div>

			<Tabs value={currentTab}>
				<TabsContent value={currentTab}>
					<Outlet />
				</TabsContent>
			</Tabs>
		</Container>
	);
}
