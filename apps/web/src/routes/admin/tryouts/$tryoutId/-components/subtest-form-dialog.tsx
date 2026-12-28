import { QuestionOrderSchema } from "@bimbelbeta/contract/common/enums";
import { useMutation, useQuery } from "@tanstack/react-query";
import { type } from "arktype";
import { ActionError } from "@/components/ui/action-error";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";

const subtestSchema = type({
	name: "string >= 1",
	description: "string",
	duration: type("number.integer >= 1").configure({ message: "Isi dengan angka bulat, minimal 1 menit" }),
	questionOrder: QuestionOrderSchema,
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
	onSuccess: () => Promise<void>;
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
					onSuccess={onSuccess}
					onClose={() => onOpenChange(false)}
				/>
			</DialogContent>
		</Dialog>
	);
}

function SubtestForm({
	tryoutId,
	subtestId,
	onSuccess,
	onClose,
}: {
	tryoutId: number;
	subtestId?: number;
	onSuccess: () => Promise<void>;
	onClose: () => void;
}) {
	const [isDone, showDone] = useDone();
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const subtest = data?.subtests.find(({ id }) => id === subtestId);

	const createMutation = useMutation(
		orpc.admin.tryout.subtest.create.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Subtest ditambahkan");
				onClose();
			},
		}),
	);

	const updateMutation = useMutation(
		orpc.admin.tryout.subtest.update.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Subtest diperbarui");
				onClose();
			},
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
			<form.Form className={modalFormSurface}>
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
					<ActionError error={subtestId ? updateMutation.error : createMutation.error} />
					<form.SubmitButton isDone={isDone}>{subtestId ? "Simpan perubahan" : "Tambah subtest"}</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
