import { StudyProgramCategorySchema } from "@bimbelbeta/contract/common/enums";
import type { StudyProgramCategory } from "@bimbelbeta/contract/common/enums";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import {
	categoryOptions,
	NO_ACCREDITATION,
	programDetailsFieldMap,
	ProgramDetailsFields,
	programDetailsSchema,
} from "./program-fields";

export interface UniversityProgram {
	id: number;
	studyProgram: {
		id: number;
		name: string;
		category: StudyProgramCategory | null;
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

const programSchema = type({
	"...": programDetailsSchema,
	name: type(/\S/).configure({ message: "Isi nama program studi" }),
	category: StudyProgramCategorySchema.or("null"),
	isActive: "boolean",
});

export function EditProgramDialog({ universityProgram, open, onSuccess, onOpenChange }: EditProgramDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="lg" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>Edit {universityProgram?.studyProgram.name}</DialogTitle>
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
	const queryClient = useQueryClient();
	const { studyProgram } = universityProgram;

	const updateStudyProgram = useMutation(
		orpc.admin.university.studyPrograms.update.mutationOptions({
			onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() }),
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);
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
		name: studyProgram.name,
		category: studyProgram.category,
		tuition: universityProgram.tuition,
		capacity: universityProgram.capacity,
		accreditation: universityProgram.accreditation ?? NO_ACCREDITATION,
		averageScore: universityProgram.averageScore,
		isActive: universityProgram.isActive,
	};

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			const name = value.name.trim();
			if (name !== studyProgram.name || value.category !== studyProgram.category) {
				await updateStudyProgram.mutateAsync({
					id: studyProgram.id,
					name,
					category: value.category ?? undefined,
				});
			}
			await updateMutation.mutateAsync({
				id: universityProgram.id,
				tuition: value.tuition,
				capacity: value.capacity,
				accreditation: value.accreditation === NO_ACCREDITATION ? null : value.accreditation,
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
					<form.AppField name="name">
						{(field) => (
							<field.TextField
								label="Nama program studi"
								hint="Nama dan kategori berlaku di semua universitas dengan program studi ini."
							/>
						)}
					</form.AppField>
					<form.AppField name="category">
						{(field) => <field.SelectField label="Kategori" placeholder="Pilih kategori" options={categoryOptions} />}
					</form.AppField>
					<ProgramDetailsFields form={form} fields={programDetailsFieldMap} />
					<form.AppField name="isActive">{(field) => <field.SwitchField label="Status aktif" />}</form.AppField>
				</DialogBody>

				<DialogFooter>
					<form.SubmitButton>Simpan perubahan</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
