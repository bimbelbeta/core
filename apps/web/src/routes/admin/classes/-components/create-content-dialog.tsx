import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

type CreateContentDialogProps = {
	subjectId: number;
	nextOrder: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export function CreateContentDialog({ subjectId, nextOrder, open, onOpenChange }: CreateContentDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="text-base">Tambah konten</DialogTitle>
					<DialogDescription>Buat konten baru</DialogDescription>
				</DialogHeader>
				<CreateContentForm subjectId={subjectId} nextOrder={nextOrder} onCreated={() => onOpenChange(false)} />
			</DialogContent>
		</Dialog>
	);
}

function CreateContentForm({
	subjectId,
	nextOrder,
	onCreated,
}: {
	subjectId: number;
	nextOrder: number;
	onCreated: () => void;
}) {
	const queryClient = useQueryClient();

	const createMutation = useMutation(
		orpc.admin.content.create.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				queryClient.invalidateQueries({ queryKey: orpc.subject.listContent.key() });
				onCreated();
			},
			onError: (error) => {
				toast.error(error.message || "Gagal membuat konten");
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			title: "",
			withNote: true,
		},
		onSubmit: async ({ value }) => {
			if (!value.withNote) {
				toast.error("Konten baru harus memiliki minimal satu komponen. Aktifkan catatan materi.");
				return;
			}

			createMutation.mutate({
				subjectId,
				title: value.title,
				order: nextOrder,
				note: { content: {} },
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
			<form.Field name="withNote">
				{(field) => (
					<div className="flex items-center gap-2">
						<Checkbox
							id={field.name}
							checked={field.state.value}
							onCheckedChange={(checked) => field.handleChange(Boolean(checked))}
						/>
						<Label htmlFor={field.name} className="font-normal">
							Buat catatan materi awal (minimal satu komponen per konten)
						</Label>
					</div>
				)}
			</form.Field>
			<DialogFooter>
				<form.Subscribe>
					{(state) => (
						<Button
							isPending={createMutation.isPending}
							type="submit"
							size="xs"
							disabled={!state.canSubmit || createMutation.isPending}
						>
							Simpan
						</Button>
					)}
				</form.Subscribe>
			</DialogFooter>
		</form>
	);
}
