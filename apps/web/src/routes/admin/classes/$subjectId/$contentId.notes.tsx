import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import Loader from "@/components/shared/loader";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import {
	AdminContentDeleteDialog,
	AdminContentEditorHeader,
	ContentEditorField,
} from "../-components/content-editor-header";

export const Route = createFileRoute("/admin/classes/$subjectId/$contentId/notes")({
	staticData: { breadcrumb: "Catatan" },
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const queryClient = useQueryClient();

	const content = useQuery(
		orpc.subject.findContent.queryOptions({
			input: { contentId },
		}),
	);

	const saveMutation = useMutation(
		orpc.admin.content.upsertNote.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				queryClient.invalidateQueries({
					queryKey: orpc.subject.findContent.queryKey({
						input: { contentId },
					}),
				});
			},
			onError: (error) => {
				toast.error(error.message || "Gagal menyimpan catatan");
			},
		}),
	);

	const deleteMutation = useMutation(
		orpc.admin.content.removeNote.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				queryClient.invalidateQueries({
					queryKey: orpc.subject.findContent.queryKey({
						input: { contentId },
					}),
				});
			},
			onError: (error) => {
				toast.error(error.message || "Gagal menghapus catatan");
			},
		}),
	);

	const form = useAppForm({
		defaultValues: {
			content: {} as Record<string, unknown>,
		},
		onSubmit: async ({ value }) => {
			saveMutation.mutate({
				id: contentId,
				content: value.content,
			});
		},
		validators: {
			onSubmit: type({
				content: "object",
			}),
		},
	});

	if (content.data?.note) {
		if (form.state.values.content !== content.data.note.content) {
			form.setFieldValue("content", (content.data.note.content as Record<string, unknown>) || {});
		}
	}

	if (content.isPending) {
		return <Loader />;
	}

	if (content.isError) {
		return <Typography tone="destructive">Error: {content.error.message}</Typography>;
	}

	if (!content.data) return notFound();

	const hasNote = !!content.data.note;

	return (
		<div className="flex flex-col gap-3">
			<AdminContentEditorHeader title="Edit Catatan Materi">
				<Button isPending={saveMutation.isPending} size="xs" onClick={() => form.handleSubmit()}>
					Simpan
				</Button>
				{hasNote && (
					<AdminContentDeleteDialog
						triggerLabel="Hapus"
						title="Hapus Catatan?"
						description="Apakah Anda yakin ingin menghapus catatan ini? Tindakan ini tidak dapat dibatalkan."
						confirmLabel="Hapus"
						onConfirm={() => deleteMutation.mutateAsync({ id: contentId })}
					/>
				)}
			</AdminContentEditorHeader>

			<form.AppForm>
				<form.Form className="space-y-3">
					<form.AppField name="content">{() => <ContentEditorField label="Catatan Materi" />}</form.AppField>
				</form.Form>
			</form.AppForm>
		</div>
	);
}
