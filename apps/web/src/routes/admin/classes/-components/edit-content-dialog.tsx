import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";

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
					<DialogTitle className="text-base">Edit Konten</DialogTitle>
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
						{field.state.meta.errors.map((error) => (
							<Typography key={error?.message} tone="destructive">
								{error?.message}
							</Typography>
						))}
					</div>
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
