import { useMutation, useQuery } from "@tanstack/react-query";
import { type } from "arktype";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

const subtestSchema = type({
	name: "string >= 1",
	description: "string",
	duration: type("number.integer >= 1").configure({ message: "Isi dengan angka bulat, minimal 1 menit" }),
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

export function SubtestFormDialog({
	open,
	onOpenChange,
	onSuccess,
	tryoutId,
	subtestId,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
	tryoutId: number;
	subtestId?: number;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="lg" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>{subtestId ? "Edit subtest" : "Tambah subtest"}</DialogTitle>
				</DialogHeader>
				<SubtestForm
					tryoutId={tryoutId}
					subtestId={subtestId}
					onSuccess={() => {
						onSuccess();
						onOpenChange(false);
					}}
				/>
			</DialogContent>
		</Dialog>
	);
}

function SubtestForm({
	tryoutId,
	subtestId,
	onSuccess,
}: {
	tryoutId: number;
	subtestId?: number;
	onSuccess: () => void;
}) {
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const subtest = data?.subtests.find(({ id }) => id === subtestId);

	const createMutation = useMutation(
		orpc.admin.tryout.subtest.create.mutationOptions({
			onSuccess: () => {
				toast.success("Subtest berhasil dibuat");
				onSuccess();
			},
			onError: (error) => toast.error(getErrorMessage(error)),
		}),
	);

	const updateMutation = useMutation(
		orpc.admin.tryout.subtest.update.mutationOptions({
			onSuccess: () => {
				toast.success("Subtest berhasil diperbarui");
				onSuccess();
			},
			onError: (error) => toast.error(getErrorMessage(error)),
		}),
	);

	const form = useAppForm({
		defaultValues: subtest
			? {
					name: subtest.name,
					description: subtest.description ?? "",
					duration: subtest.duration,
					questionOrder: subtest.questionOrder === "random" ? ("random" as const) : ("sequential" as const),
				}
			: defaultValues,
		onSubmit: async ({ value }) => {
			if (subtestId) await updateMutation.mutateAsync({ id: subtestId, ...value });
			else await createMutation.mutateAsync({ tryoutId, ...value });
		},
		validators: {
			onChange: subtestSchema,
		},
	});

	return (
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
					<form.SubmitButton>{subtestId ? "Simpan perubahan" : "Tambah subtest"}</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
