import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import type { ContentListItem } from "@/components/classes/classes-types";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

function useContentMutationHandlers(onDone: () => void) {
	const queryClient = useQueryClient();
	return {
		onSuccess: (data: { message: string }) => {
			toast.success(data.message);
			void queryClient.invalidateQueries({ queryKey: orpc.subject.listContent.key() });
			onDone();
		},
		onError: (error: Error) => toast.error(getErrorMessage(error)),
	};
}

function ContentTitleDialog({
	open,
	onOpenChange,
	heading,
	description,
	defaultTitle,
	onSubmit,
}: DialogProps & ContentTitleFormProps & { heading: string }) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="sm" aria-describedby={description ? undefined : undefined}>
				<DialogHeader>
					<DialogTitle>{heading}</DialogTitle>
				</DialogHeader>
				<ContentTitleForm description={description} defaultTitle={defaultTitle} onSubmit={onSubmit} />
			</DialogContent>
		</Dialog>
	);
}

type ContentTitleFormProps = {
	description?: string;
	defaultTitle: string;
	onSubmit: (title: string) => Promise<void>;
};

function ContentTitleForm({ description, defaultTitle, onSubmit }: ContentTitleFormProps) {
	const form = useAppForm({
		defaultValues: { title: defaultTitle },
		onSubmit: ({ value }) => onSubmit(value.title),
		validators: { onSubmit: type({ title: "string >= 1" }) },
	});

	return (
		<form.AppForm>
			<form.Form className="flex min-h-0 flex-1 flex-col">
				<DialogBody>
					{description && <DialogDescription>{description}</DialogDescription>}
					<form.Field name="title">
						{(field) => (
							<div className="space-y-2">
								<Label htmlFor={field.name}>Judul</Label>
								<Input
									id={field.name}
									name={field.name}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
									placeholder="Masukkan judul konten"
								/>
								<FieldError errors={field.state.meta.errors} />
							</div>
						)}
					</form.Field>
				</DialogBody>
				<DialogFooter>
					<form.SubmitButton>Simpan</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}

export function CreateContentDialog({
	subjectId,
	nextOrder,
	open,
	onOpenChange,
}: DialogProps & { subjectId: number; nextOrder: number }) {
	const mutation = useMutation(
		orpc.admin.content.create.mutationOptions(useContentMutationHandlers(() => onOpenChange(false))),
	);
	return (
		<ContentTitleDialog
			open={open}
			onOpenChange={onOpenChange}
			heading="Tambah konten"
			description="Konten baru dibuat dengan catatan materi kosong."
			defaultTitle=""
			onSubmit={async (title) => {
				await mutation.mutateAsync({ subjectId, title, order: nextOrder, note: { content: {} } });
			}}
		/>
	);
}

export function EditContentDialog({ item, open, onOpenChange }: DialogProps & { item: ContentListItem | null }) {
	const mutation = useMutation(
		orpc.admin.content.update.mutationOptions(useContentMutationHandlers(() => onOpenChange(false))),
	);
	if (!item) return null;
	return (
		<ContentTitleDialog
			key={item.id}
			open={open}
			onOpenChange={onOpenChange}
			heading="Edit konten"
			defaultTitle={item.title}
			onSubmit={async (title) => {
				await mutation.mutateAsync({ id: item.id, title });
			}}
		/>
	);
}

export function DeleteContentDialog({ item, open, onOpenChange }: DialogProps & { item: ContentListItem | null }) {
	const mutation = useMutation(
		orpc.admin.content.remove.mutationOptions(useContentMutationHandlers(() => onOpenChange(false))),
	);
	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title={item ? `Hapus “${item.title}”?` : "Hapus konten?"}
			description="Konten ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini."
			onConfirm={async () => {
				if (item) await mutation.mutateAsync({ id: item.id });
			}}
		/>
	);
}
