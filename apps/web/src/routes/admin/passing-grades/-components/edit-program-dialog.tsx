import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

interface UniversityProgram {
	id: number;
	studyProgram: {
		id: number;
		name: string;
		category: string | null;
	};
	tuition: number | null;
	capacity: number | null;
	accreditation: string | null;
	averageScore: number | null;
	isActive: boolean;
}

interface EditProgramDialogProps {
	universityProgram: UniversityProgram | null;
	open: boolean;
	onSuccess: () => Promise<void>;
	onOpenChange: (open: boolean) => void;
}

const accreditationOptions = [
	{ value: "none", label: "-" },
	...["Unggul", "A", "B", "C", "Baik Sekali", "Baik"].map((value) => ({ value, label: value })),
];

const programSchema = type({
	tuition: "number | null",
	capacity: "number | null",
	accreditation: "string",
	averageScore: type("number | null").narrow(
		(score, ctx) => score !== null || ctx.reject({ message: "Isi skor rata-rata" }),
	),
	isActive: "boolean",
});

export function EditProgramDialog({ universityProgram, open, onSuccess, onOpenChange }: EditProgramDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="lg" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>
						Edit {universityProgram?.studyProgram.name}
						{universityProgram?.studyProgram.category && ` (${universityProgram.studyProgram.category})`}
					</DialogTitle>
				</DialogHeader>
				{universityProgram && (
					<EditProgramForm
						key={universityProgram.id}
						universityProgram={universityProgram}
						onSuccess={async () => {
							await onSuccess();
							onOpenChange(false);
						}}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}

function EditProgramForm({
	universityProgram,
	onSuccess,
}: {
	universityProgram: UniversityProgram;
	onSuccess: () => Promise<void>;
}) {
	const updateMutation = useMutation(
		orpc.admin.university.universityPrograms.update.mutationOptions({
			onSuccess: () => {
				toast.success("Program studi berhasil diperbarui");
				return onSuccess();
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	const defaultValues: typeof programSchema.infer = {
		tuition: universityProgram.tuition,
		capacity: universityProgram.capacity,
		accreditation: universityProgram.accreditation ?? "none",
		averageScore: universityProgram.averageScore,
		isActive: universityProgram.isActive,
	};

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await updateMutation.mutateAsync({
				id: universityProgram.id,
				tuition: value.tuition,
				capacity: value.capacity,
				accreditation: value.accreditation === "none" ? null : value.accreditation,
				averageScore: value.averageScore ?? undefined,
				isActive: value.isActive,
			});
		},
		validators: {
			onChange: programSchema,
		},
	});

	return (
		<form.AppForm>
			<form.Form className="flex min-h-0 flex-1 flex-col">
				<DialogBody>
					<form.AppField name="tuition">
						{(field) => <field.NumberField label="Biaya (Rp)" optional min={0} placeholder="5.000.000" />}
					</form.AppField>
					<form.AppField name="capacity">
						{(field) => <field.NumberField label="Kapasitas" optional min={0} placeholder="100" />}
					</form.AppField>
					<form.AppField name="accreditation">
						{(field) => (
							<field.SelectField label="Akreditasi" optional placeholder="Pilih..." options={accreditationOptions} />
						)}
					</form.AppField>
					<form.AppField name="averageScore">
						{(field) => <field.NumberField label="Skor rata-rata" min={0} placeholder="500" />}
					</form.AppField>
					<form.AppField name="isActive">{(field) => <field.SwitchField label="Status aktif" />}</form.AppField>
				</DialogBody>

				<DialogFooter>
					<form.SubmitButton>Simpan perubahan</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
