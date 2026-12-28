import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { useRef, useState } from "react";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import { useAppForm } from "@/hooks/use-app-form";
import { isRecord } from "@/lib/content-text";
import { orpc } from "@/lib/orpc";
import {
	AdminContentEditorLoader,
	AdminContentFormActions,
	ContentEditorField,
} from "../-components/content-editor-header";
import { useContentMutationOptions } from "../-hooks/use-content-mutation-options";

export const Route = createFileRoute("/admin/classes/$subjectId/$contentId/notes")({
	staticData: { breadcrumb: "Catatan" },
	component: RouteComponent,
});

function NotesEditorForm({
	contentId,
	initialNote,
}: {
	contentId: number;
	initialNote: { content: unknown } | null | undefined;
}) {
	const { saveOptions, deleteOptions } = useContentMutationOptions();
	const [isUploading, setIsUploading] = useState(false);
	const isUploadingRef = useRef(false);

	const handleUploadingChange = (uploading: boolean) => {
		isUploadingRef.current = uploading;
		setIsUploading(uploading);
	};

	const saveMutation = useMutation(orpc.admin.content.upsertNote.mutationOptions(saveOptions));
	const deleteMutation = useMutation(orpc.admin.content.removeNote.mutationOptions(deleteOptions));

	const form = useAppForm({
		defaultValues: {
			content: isRecord(initialNote?.content) ? initialNote.content : {},
		},
		onSubmit: async ({ value }) => {
			if (isUploadingRef.current) return;
			await saveMutation.mutateAsync({
				id: contentId,
				content: value.content,
			});
			form.reset(value);
		},
		validators: {
			onSubmit: type({
				content: "object",
			}),
		},
	});

	const hasNote = !!initialNote;

	return (
		<div className="flex flex-col gap-3">
			<UnsavedChangesGuard hasChanges={() => isUploading || !form.state.isDefaultValue} />
			<AdminContentFormActions
				deletion={
					hasNote && {
						title: "Hapus catatan ini?",
						description: "Catatan materi ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini.",
						confirmLabel: "Hapus catatan",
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
					<form.AppField name="content">
						{() => <ContentEditorField label="Catatan materi" onUploadingChange={handleUploadingChange} />}
					</form.AppField>
				</form.Form>
			</form.AppForm>
		</div>
	);
}

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();

	return (
		<AdminContentEditorLoader rawContentId={rawContentId}>
			{(contentId, data) => <NotesEditorForm key={contentId} contentId={contentId} initialNote={data.note} />}
		</AdminContentEditorLoader>
	);
}
