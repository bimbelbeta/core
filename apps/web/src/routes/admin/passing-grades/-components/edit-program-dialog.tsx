import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { useEffect } from "react";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

interface EditProgramDialogProps {
	universityProgram: {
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
	} | null;
	open: boolean;
	onSuccess: () => void;
	onOpenChange: (open: boolean) => void;
}

const accreditationOptions = [
	{ value: "none", label: "-" },
	...["Unggul", "A", "B", "C", "Baik Sekali", "Baik"].map((value) => ({ value, label: value })),
];

export function EditProgramDialog({ universityProgram, open, onSuccess, onOpenChange }: EditProgramDialogProps) {
	const form = useAppForm({
		defaultValues: {
			tuition: "",
			capacity: "",
			accreditation: "none",
			averageScore: "",
			isActive: true,
		},
		onSubmit: async ({ value }) => {
			if (!universityProgram) return;
			await updateMutation.mutateAsync({
				id: universityProgram.id,
				tuition: value.tuition ? Number(value.tuition) : undefined,
				capacity: value.capacity ? Number(value.capacity) : undefined,
				accreditation: value.accreditation === "none" ? undefined : value.accreditation || undefined,
				averageScore: value.averageScore ? Number(value.averageScore) : undefined,
				isActive: value.isActive,
			});
		},
		validators: {
			onChange: type({
				tuition: "string?",
				capacity: "string?",
				accreditation: "string?",
				averageScore: "string?",
				isActive: "boolean",
			}),
		},
	});

	useEffect(() => {
		if (universityProgram) {
			form.reset({
				tuition:
					universityProgram.tuition !== null && universityProgram.tuition !== undefined
						? String(universityProgram.tuition)
						: "",
				capacity:
					universityProgram.capacity !== null && universityProgram.capacity !== undefined
						? String(universityProgram.capacity)
						: "",
				accreditation: universityProgram.accreditation ?? "none",
				averageScore:
					universityProgram.averageScore !== null && universityProgram.averageScore !== undefined
						? String(universityProgram.averageScore)
						: "",
				isActive: universityProgram.isActive,
			});
		}
	}, [universityProgram, form]);

	const updateMutation = useMutation(
		orpc.admin.university.universityPrograms.update.mutationOptions({
			onSuccess: () => {
				toast.success("Program studi berhasil diperbarui");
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
					<DialogTitle>
						Edit {universityProgram?.studyProgram.name}
						{universityProgram?.studyProgram.category && ` (${universityProgram.studyProgram.category})`}
					</DialogTitle>
				</DialogHeader>

				{universityProgram && (
					<form.AppForm>
						<form.Form className="flex min-h-0 flex-1 flex-col">
							<DialogBody>
								<form.AppField name="tuition">
									{(field) => <field.TextField label="Biaya (Rp)" optional type="number" placeholder="5.000.000" />}
								</form.AppField>
								<form.AppField name="capacity">
									{(field) => <field.TextField label="Kapasitas" optional type="number" placeholder="100" />}
								</form.AppField>
								<form.AppField name="accreditation">
									{(field) => (
										<field.SelectField
											label="Akreditasi"
											optional
											placeholder="Pilih..."
											options={accreditationOptions}
										/>
									)}
								</form.AppField>
								<form.AppField name="averageScore">
									{(field) => <field.TextField label="Skor rata-rata" optional type="number" placeholder="500" />}
								</form.AppField>
								<form.AppField name="isActive">{(field) => <field.SwitchField label="Status aktif" />}</form.AppField>
							</DialogBody>

							<DialogFooter>
								<form.SubmitButton>Simpan perubahan</form.SubmitButton>
							</DialogFooter>
						</form.Form>
					</form.AppForm>
				)}
			</DialogContent>
		</Dialog>
	);
}
