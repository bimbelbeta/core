import { VideoCamera, VideoCameraSlash } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import YouTubePlayer from "@/components/shared/youtube-player";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { useAppForm } from "@/hooks/use-app-form";
import { useDebounceValue } from "@/hooks/use-debounce-value";
import { isRecord } from "@/lib/content-text";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import { extractYouTubeId } from "@/lib/youtube";
import {
	AdminContentDeleteDialog,
	AdminContentEditorActions,
	AdminContentEditorLoader,
	ContentEditorField,
} from "../-components/content-editor-header";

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
					<YouTubePlayer videoId={videoId} />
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
	const queryClient = useQueryClient();
	const [showPreview, setShowPreview] = useState(true);

	const saveMutation = useMutation(
		orpc.admin.content.upsertVideo.mutationOptions({
			meta: saveStatusMeta,
			onSuccess: () => {
				return queryClient.invalidateQueries({
					queryKey: orpc.subject.key(),
				});
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);

	const deleteMutation = useMutation(
		orpc.admin.content.removeVideo.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				void queryClient.invalidateQueries({
					queryKey: orpc.subject.key(),
				});
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);

	const form = useAppForm({
		defaultValues: {
			videoUrl: initialVideo?.videoUrl || "",
			content: isRecord(initialVideo?.content) ? initialVideo.content : {},
		},
		onSubmit: async ({ value }) => {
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
			<UnsavedChangesGuard hasChanges={() => !form.state.isDefaultValue} />
			<AdminContentEditorActions>
				{hasVideo && (
					<AdminContentDeleteDialog
						triggerLabel="Hapus"
						title="Hapus video ini?"
						description="Video materi ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini."
						confirmLabel="Hapus video"
						onConfirm={async () => {
							await deleteMutation.mutateAsync({ id: contentId });
						}}
					/>
				)}
				<Button isPending={saveMutation.isPending} size="xs" onClick={() => form.handleSubmit()}>
					Simpan
				</Button>
			</AdminContentEditorActions>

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
							{() => <ContentEditorField label="Konten video (deskripsi)" />}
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
