import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import type { ContentListItem } from "@/components/classes/classes-types";
import { Button } from "@/components/ui/button";
import {
	Dialog,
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
import { orpc } from "@/lib/orpc";

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

function useContentMutationHandlers(onDone: () => void) {
	const queryClient = useQueryClient();
	return {
		onSuccess: (data: { message: string }) => {
			toast.success(data.message);
			queryClient.invalidateQueries({ queryKey: orpc.subject.listContent.key() });
			onDone();
		},
		onError: (error: Error) => toast.error(error.message),
	};
}

function ContentTitleDialog({
	open,
	onOpenChange,
	heading,
	description,
	defaultTitle,
	isPending,
	onSubmit,
}: DialogProps & {
	heading: string;
	description: string;
	defaultTitle: string;
	isPending: boolean;
	onSubmit: (title: string) => void;
}) {
	const form = useForm({
		defaultValues: { title: defaultTitle },
		onSubmit: ({ value }) => onSubmit(value.title),
		validators: { onSubmit: type({ title: "string >= 1" }) },
	});

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{heading}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						form.handleSubmit();
					}}
					className="space-y-3"
				>
					<form.Field name="title">
						{(field) => (
							<div className="space-y-2">
								<Label htmlFor={field.name}>Judul</Label>
								<Input
									id={field.name}
									name={field.name}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
									placeholder="Masukkan judul konten"
								/>
								<FieldError errors={field.state.meta.errors} />
							</div>
						)}
					</form.Field>
					<DialogFooter>
						<form.Subscribe selector={(state) => state.canSubmit}>
							{(canSubmit) => (
								<Button isPending={isPending} type="submit" size="xs" disabled={!canSubmit || isPending}>
									Simpan
								</Button>
							)}
						</form.Subscribe>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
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
			isPending={mutation.isPending}
			onSubmit={(title) => mutation.mutate({ subjectId, title, order: nextOrder, note: { content: {} } })}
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
			description="Ubah judul konten"
			defaultTitle={item.title}
			isPending={mutation.isPending}
			onSubmit={(title) => mutation.mutate({ id: item.id, title })}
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
			title="Hapus Konten?"
			description={`Apakah Anda yakin ingin menghapus konten "${item?.title}"? Tindakan ini tidak dapat dibatalkan.`}
			onConfirm={async () => item && mutation.mutateAsync({ id: item.id })}
		/>
	);
}
