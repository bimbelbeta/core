import { createFileRoute, notFound } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import Loader from "@/components/shared/loader";
import YouTubePlayer from "@/components/shared/youtube-player";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Typography } from "@/components/ui/typography";
import { useContentWithProgress } from "@/hooks/use-content-progress";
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
		return <Loader />;
	}

	if (content.isLoadingError) {
		return <ErrorState title="Video materi gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	const video = content.data.video;
	if (!video) {
		return (
			<div className="space-y-4">
				<Typography as="p">Video materi</Typography>
				<EmptyState
					title="Belum ada video materi"
					desc="Video pembahasan untuk materi ini akan muncul di sini setelah tersedia."
				/>
			</div>
		);
	}

	const videoId = extractYouTubeId(video.videoUrl);

	return (
		<div className="space-y-6">
			<Typography as="p">Video materi</Typography>

			<div className="aspect-video w-full">
				<YouTubePlayer videoId={videoId} />
			</div>

			<Typography variant="subtitle1" weight="bold" as="h2">
				{content.data.title}
			</Typography>
			<hr className="border-neutral-300" />

			<Typography variant="subtitle3" as="h3">
				Tentang Video
			</Typography>
			<TiptapRenderer content={video.content} />
		</div>
	);
}
