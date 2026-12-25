import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { isRecord } from "@/lib/content-text";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import {
	AdminContentDeleteDialog,
	AdminContentEditorActions,
	AdminContentEditorLoader,
	ContentEditorField,
} from "../-components/content-editor-header";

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
	const queryClient = useQueryClient();

	const saveMutation = useMutation(
		orpc.admin.content.upsertNote.mutationOptions({
			meta: saveStatusMeta,
			onSuccess: () => {
				return queryClient.invalidateQueries({
					queryKey: orpc.subject.findContent.queryKey({
						input: { contentId },
					}),
				});
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);

	const deleteMutation = useMutation(
		orpc.admin.content.removeNote.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				void queryClient.invalidateQueries({
					queryKey: orpc.subject.findContent.queryKey({
						input: { contentId },
					}),
				});
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);

	const form = useAppForm({
		defaultValues: {
			content: isRecord(initialNote?.content) ? initialNote.content : {},
		},
		onSubmit: async ({ value }) => {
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
			<UnsavedChangesGuard hasChanges={() => !form.state.isDefaultValue} />
			<AdminContentEditorActions>
				{hasNote && (
					<AdminContentDeleteDialog
						triggerLabel="Hapus"
						title="Hapus catatan ini?"
						description="Catatan materi ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini."
						confirmLabel="Hapus catatan"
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
					<form.AppField name="content">{() => <ContentEditorField label="Catatan materi" />}</form.AppField>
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
