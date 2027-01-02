import { VideoCamera, VideoCameraSlash } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { useRef, useState } from "react";
import { LazyYouTubePlayer } from "@/components/shared/lazy-youtube-player";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Typography } from "@/components/ui/typography";
import { useAppForm } from "@/hooks/use-app-form";
import { useDebounceValue } from "@/hooks/use-debounce-value";
import { isRecord } from "@/lib/content-text";
import { orpc } from "@/lib/orpc";
import { extractYouTubeId } from "@/lib/youtube";
import {
	AdminContentEditorLoader,
	AdminContentFormActions,
	ContentEditorField,
} from "../-components/content-editor-header";
import { useContentMutationOptions } from "../-hooks/use-content-mutation-options";

export const Route = createFileRoute("/admin/classes/$subjectId/$contentId/video")({
	staticData: { breadcrumb: "Video" },
	component: RouteComponent,
});

function VideoPreview({ url }: { url: string }) {
	const debouncedVideoUrl = useDebounceValue(url, 500);
	const videoId = extractYouTubeId(debouncedVideoUrl);

	return (
		<div className="space-y-2">
			<Label>Pratinjau</Label>
			{videoId ? (
				<div className="aspect-video w-full overflow-hidden rounded-lg border">
					<LazyYouTubePlayer videoId={videoId} />
				</div>
			) : (
				<div className="border-muted-foreground/30 bg-muted/50 flex aspect-video w-full items-center justify-center rounded-lg border border-dashed">
					<Typography tone="muted">
						{debouncedVideoUrl ? "URL tidak valid" : "Masukkan URL YouTube untuk melihat pratinjau"}
					</Typography>
				</div>
			)}
		</div>
	);
}

function VideoEditorForm({
	contentId,
	initialVideo,
}: {
	contentId: number;
	initialVideo: { videoUrl: string; content: unknown } | null | undefined;
}) {
	const { saveOptions, deleteOptions } = useContentMutationOptions();
	const [showPreview, setShowPreview] = useState(true);
	const [isUploading, setIsUploading] = useState(false);
	const isUploadingRef = useRef(false);

	const handleUploadingChange = (uploading: boolean) => {
		isUploadingRef.current = uploading;
		setIsUploading(uploading);
	};

	const saveMutation = useMutation(orpc.admin.content.upsertVideo.mutationOptions(saveOptions));
	const deleteMutation = useMutation(orpc.admin.content.removeVideo.mutationOptions(deleteOptions));

	const form = useAppForm({
		defaultValues: {
			videoUrl: initialVideo?.videoUrl || "",
			content: isRecord(initialVideo?.content) ? initialVideo.content : {},
		},
		onSubmit: async ({ value }) => {
			if (isUploadingRef.current) return;
			await saveMutation.mutateAsync({
				id: contentId,
				videoUrl: value.videoUrl,
				content: value.content,
			});
			form.reset(value);
		},
		validators: {
			onSubmit: type({
				videoUrl: type("string").narrow(
					(url, ctx) =>
						extractYouTubeId(url) !== "" ||
						ctx.reject({ message: "Masukkan URL video YouTube, misalnya https://youtu.be/…" }),
				),
				content: "object",
			}),
		},
	});

	const hasVideo = !!initialVideo;

	return (
		<div className="flex flex-col gap-3">
			<UnsavedChangesGuard hasChanges={() => isUploading || !form.state.isDefaultValue} />
			<AdminContentFormActions
				deletion={
					hasVideo && {
						title: "Hapus video ini?",
						description: "Video materi ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini.",
						confirmLabel: "Hapus video",
						onConfirm: async () => {
							await deleteMutation.mutateAsync({ id: contentId });
						},
					}
				}
				isSaving={saveMutation.isPending}
				isUploading={isUploading}
				onSave={() => form.handleSubmit()}
			/>

			<form.AppForm>
				<form.Form className="space-y-3">
					<form.Field name="videoUrl">
						{(field) => (
							<div className="space-y-2">
								<div className="flex items-center justify-between">
									<Label htmlFor={field.name}>URL video (YouTube)</Label>
									<div className="flex items-center gap-2">
										{showPreview ? <VideoCamera className="size-4" /> : <VideoCameraSlash className="size-4" />}
										<Switch checked={showPreview} onCheckedChange={setShowPreview} aria-label="Pratinjau video" />
									</div>
								</div>
								<Input
									id={field.name}
									name={field.name}
									type="url"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
									placeholder="https://www.youtube.com/watch?v=..."
								/>
								<FieldError errors={field.state.meta.errors} />
							</div>
						)}
					</form.Field>

					{showPreview && (
						<form.Subscribe selector={(state) => state.values.videoUrl}>
							{(videoUrl) => <VideoPreview url={videoUrl} />}
						</form.Subscribe>
					)}

					<div className="space-y-2">
						<Label>Konten video (deskripsi)</Label>
						<form.AppField name="content">
							{() => <ContentEditorField label="Konten video (deskripsi)" onUploadingChange={handleUploadingChange} />}
						</form.AppField>
					</div>
				</form.Form>
			</form.AppForm>
		</div>
	);
}

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();

	return (
		<AdminContentEditorLoader rawContentId={rawContentId}>
			{(contentId, data) => <VideoEditorForm key={contentId} contentId={contentId} initialVideo={data.video} />}
		</AdminContentEditorLoader>
	);
}
