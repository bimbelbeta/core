import { createFileRoute, notFound } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import Loader from "@/components/shared/loader";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Typography } from "@/components/ui/typography";
import { useContentWithProgress } from "@/hooks/use-content-progress";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export const Route = createFileRoute("/_authenticated/classes/$subjectId/$contentId/notes")({
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const content = useContentWithProgress(contentId, "note");

	if (content.isPending) {
		return <Loader />;
	}

	if (content.isLoadingError) {
		return <ErrorState title="Catatan materi gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	const note = content.data.note;
	if (!note) {
		return (
			<div className="space-y-4">
				<Typography variant="subtitle3" as="p">
					Catatan materi
				</Typography>
				<EmptyState
					title="Belum ada catatan materi"
					desc="Catatan untuk materi ini akan muncul di sini setelah tersedia."
				/>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<Typography variant="subtitle3" as="p">
				Catatan materi
			</Typography>

			<Typography variant="subtitle1" weight="bold" as="h2">
				{content.data.title}
			</Typography>

			<hr className="border-neutral-300" />

			<Typography variant="subtitle3" as="h3">
				Tentang Materi
			</Typography>

			<TiptapRenderer content={note.content} />
		</div>
	);
}
