import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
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
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";
import { ContentTitleField } from "./content-title-field";

type EditContentDialogProps = {
	item: ContentListItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export function EditContentDialog({ item, open, onOpenChange }: EditContentDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Edit Konten</DialogTitle>
					<DialogDescription>Ubah judul konten</DialogDescription>
				</DialogHeader>
				{item && <EditContentForm item={item} onSaved={() => onOpenChange(false)} />}
			</DialogContent>
		</Dialog>
	);
}

function EditContentForm({ item, onSaved }: { item: ContentListItem; onSaved: () => void }) {
	const queryClient = useQueryClient();

	const updateMutation = useMutation(
		orpc.admin.content.update.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				queryClient.invalidateQueries({ queryKey: orpc.subject.listContent.key() });
				onSaved();
			},
			onError: (error) => {
				toast.error(error.message || "Gagal memperbarui konten");
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			title: item.title,
		},
		onSubmit: async ({ value }) => {
			updateMutation.mutate({
				id: item.id,
				title: value.title,
			});
		},
		validators: {
			onSubmit: type({
				title: "string >= 1",
			}),
		},
	});

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				form.handleSubmit();
			}}
			className="space-y-3"
		>
			<form.Field name="title">
				{(field) => (
					<ContentTitleField
						name={field.name}
						value={field.state.value}
						onBlur={field.handleBlur}
						onChange={field.handleChange}
						errors={field.state.meta.errors}
					/>
				)}
			</form.Field>
			<DialogFooter>
				<form.Subscribe>
					{(state) => (
						<Button
							isPending={updateMutation.isPending}
							type="submit"
							size="xs"
							disabled={!state.canSubmit || updateMutation.isPending}
						>
							Simpan
						</Button>
					)}
				</form.Subscribe>
			</DialogFooter>
		</form>
	);
}
