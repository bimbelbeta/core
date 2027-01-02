import { createFileRoute, notFound } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LazyYouTubePlayer } from "@/components/shared/lazy-youtube-player";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { useContentWithProgress } from "@/hooks/use-content-progress";
import { hasTiptapContent } from "@/lib/content-text";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { extractYouTubeId } from "@/lib/youtube";

export const Route = createFileRoute("/_authenticated/classes/$subjectId/$contentId/video")({
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const content = useContentWithProgress(contentId, "video");

	if (content.isPending) {
		return (
			<div className="space-y-6" aria-busy>
				<Skeleton className="aspect-video w-full" />
				<div className="flex h-7.5 items-center">
					<Skeleton className="h-6 w-72 max-w-full" />
				</div>
			</div>
		);
	}

	if (content.isLoadingError) {
		return <ErrorState title="Video materi gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	const video = content.data.video;
	if (!video) {
		return (
			<EmptyState
				title="Belum ada video materi"
				desc="Video pembahasan untuk materi ini akan muncul di sini setelah tersedia."
			/>
		);
	}

	const videoId = extractYouTubeId(video.videoUrl);

	return (
		<div className="space-y-6">
			<div className="aspect-video w-full">
				<LazyYouTubePlayer videoId={videoId} />
			</div>

			<Typography variant="page" as="h1">
				{content.data.title}
			</Typography>
			{hasTiptapContent(video.content) && (
				<>
					<hr />
					<TiptapRenderer content={video.content} />
				</>
			)}
		</div>
	);
}
