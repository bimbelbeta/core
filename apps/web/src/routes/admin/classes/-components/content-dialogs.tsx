import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import type { ContentListItem } from "@/components/classes/classes-types";
import { ActionError } from "@/components/ui/action-error";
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
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

function useRefreshContents() {
	const queryClient = useQueryClient();
	return () => queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
}

function ContentTitleDialog({
	open,
	onOpenChange,
	heading,
	description,
	defaultTitle,
	isDone,
	error,
	onSubmit,
}: DialogProps & ContentTitleFormProps & { heading: string }) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="sm" aria-describedby={description ? undefined : undefined}>
				<DialogHeader>
					<DialogTitle>{heading}</DialogTitle>
				</DialogHeader>
				<ContentTitleForm
					description={description}
					defaultTitle={defaultTitle}
					isDone={isDone}
					error={error}
					onSubmit={onSubmit}
				/>
			</DialogContent>
		</Dialog>
	);
}

type ContentTitleFormProps = {
	description?: string;
	defaultTitle: string;
	isDone: boolean;
	error: Error | null;
	onSubmit: (title: string) => Promise<void>;
};

function ContentTitleForm({ description, defaultTitle, isDone, error, onSubmit }: ContentTitleFormProps) {
	const form = useAppForm({
		defaultValues: { title: defaultTitle },
		onSubmit: ({ value }) => onSubmit(value.title),
		validators: { onSubmit: type({ title: "string >= 1" }) },
	});

	return (
		<form.AppForm>
			<form.Form className={modalFormSurface}>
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
					<ActionError error={error} />
					<form.SubmitButton isDone={isDone}>Simpan</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}

export function CreateContentDialog({ subjectId, open, onOpenChange }: DialogProps & { subjectId: number }) {
	const refreshContents = useRefreshContents();
	const [isDone, showDone] = useDone();
	const mutation = useMutation(
		orpc.admin.content.create.mutationOptions({
			onSuccess: async () => {
				await refreshContents();
				await showDone("Konten ditambahkan");
				onOpenChange(false);
			},
		}),
	);
	return (
		<ContentTitleDialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) mutation.reset();
				onOpenChange(nextOpen);
			}}
			heading="Tambah konten"
			description="Konten baru dibuat dengan catatan materi kosong."
			defaultTitle=""
			isDone={isDone}
			error={mutation.error}
			onSubmit={async (title) => {
				await mutation.mutateAsync({ subjectId, title, note: { content: {} } });
			}}
		/>
	);
}

export function EditContentDialog({ item, open, onOpenChange }: DialogProps & { item: ContentListItem | null }) {
	const refreshContents = useRefreshContents();
	const [isDone, showDone] = useDone();
	const mutation = useMutation(
		orpc.admin.content.update.mutationOptions({
			onSuccess: async () => {
				await refreshContents();
				await showDone("Konten diperbarui");
				onOpenChange(false);
			},
		}),
	);
	if (!item) return null;
	return (
		<ContentTitleDialog
			key={item.id}
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) mutation.reset();
				onOpenChange(nextOpen);
			}}
			heading="Edit konten"
			defaultTitle={item.title}
			isDone={isDone}
			error={mutation.error}
			onSubmit={async (title) => {
				await mutation.mutateAsync({ id: item.id, title });
			}}
		/>
	);
}

export function DeleteContentDialog({ item, open, onOpenChange }: DialogProps & { item: ContentListItem | null }) {
	const mutation = useMutation(orpc.admin.content.remove.mutationOptions({ onSuccess: useRefreshContents() }));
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
