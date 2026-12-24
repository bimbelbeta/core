import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

const subtestSchema = type({
	name: "string >= 1",
	description: "string",
	duration: "number >= 0",
	questionOrder: "'random' | 'sequential'",
});

const defaultValues: typeof subtestSchema.infer = {
	name: "",
	description: "",
	duration: 30,
	questionOrder: "sequential",
};

const questionOrderOptions = [
	{ value: "sequential", label: "Berurutan" },
	{ value: "random", label: "Acak" },
];

export function AddSubtestDialog({
	open,
	onOpenChange,
	onSuccess,
	tryoutId,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
	tryoutId: number;
}) {
	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await createMutation.mutateAsync({
				tryoutId,
				name: value.name,
				description: value.description || undefined,
				duration: value.duration,
				questionOrder: value.questionOrder,
			});
		},
		validators: {
			onChange: subtestSchema,
		},
	});

	const createMutation = useMutation(
		orpc.admin.tryout.subtest.create.mutationOptions({
			onSuccess: () => {
				toast.success("Subtest berhasil dibuat");
				form.reset();
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="lg" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>Tambah subtest</DialogTitle>
				</DialogHeader>
				<form.AppForm>
					<form.Form className="flex min-h-0 flex-1 flex-col">
						<DialogBody>
							<form.AppField name="name">{(field) => <field.TextField label="Nama" />}</form.AppField>
							<form.AppField name="description">
								{(field) => <field.TextareaField label="Deskripsi" placeholder="Deskripsi subtest..." rows={3} />}
							</form.AppField>
							<form.AppField name="duration">{(field) => <field.NumberField label="Durasi (menit)" />}</form.AppField>
							<form.AppField name="questionOrder">
								{(field) => (
									<field.SelectField label="Urutan soal" placeholder="Pilih urutan" options={questionOrderOptions} />
								)}
							</form.AppField>
						</DialogBody>

						<DialogFooter>
							<form.SubmitButton>Tambah subtest</form.SubmitButton>
						</DialogFooter>
					</form.Form>
				</form.AppForm>
			</DialogContent>
		</Dialog>
	);
}
