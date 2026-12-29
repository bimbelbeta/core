import { createFileRoute, notFound } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Skeleton } from "@/components/ui/skeleton";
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
		return (
			<div className="space-y-6" aria-busy>
				<div className="flex h-7.5 items-center">
					<Skeleton className="h-6 w-72 max-w-full" />
				</div>
				<hr />
				<div className="space-y-3">
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-11/12" />
					<Skeleton className="h-4 w-4/5" />
					<Skeleton className="h-4 w-2/3" />
				</div>
			</div>
		);
	}

	if (content.isLoadingError) {
		return <ErrorState title="Catatan materi gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	const note = content.data.note;
	if (!note) {
		return (
			<EmptyState
				title="Belum ada catatan materi"
				desc="Catatan untuk materi ini akan muncul di sini setelah tersedia."
			/>
		);
	}

	return (
		<div className="space-y-6">
			<Typography variant="page" as="h1">
				{content.data.title}
			</Typography>

			<hr />

			<TiptapRenderer content={note.content} />
		</div>
	);
}
