import { SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { type } from "arktype";
import { useEffect } from "react";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { SUBJECT_CATEGORY_OPTIONS } from "@/lib/schemas";
import { isValidCategory, validateGradeLevel } from "./classes-constants";

interface SubjectFormValues {
	name: string;
	shortName: string;
	description: string;
	category: SubjectCategory | "";
	gradeLevel: string;
}

interface SubjectSubmitPayload {
	name: string;
	shortName: string;
	description?: string;
	category?: SubjectCategory;
	gradeLevel?: number;
}

interface SubjectFormDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	submitLabel: string;
	description?: string;
	defaultValues: SubjectFormValues;
	onSubmit: (payload: SubjectSubmitPayload) => Promise<void>;
}

export function SubjectFormDialog({
	open,
	onOpenChange,
	title,
	submitLabel,
	description,
	defaultValues,
	onSubmit,
}: SubjectFormDialogProps) {
	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			const category = value.category && isValidCategory(value.category) ? value.category : undefined;

			let gradeLevel: number | undefined;
			if (value.gradeLevel.trim()) {
				const parsed = Number.parseInt(value.gradeLevel.trim(), 10);
				if (Number.isNaN(parsed)) {
					toast.error("Tingkat kelas harus berupa angka, misalnya 10, 11, atau 12.");
					return;
				}
				if (category && category !== "utbk") {
					const validationError = validateGradeLevel(category, parsed);
					if (validationError) {
						toast.error(validationError);
						return;
					}
				}
				gradeLevel = parsed;
			}

			if (category === "utbk") {
				gradeLevel = undefined;
			}

			await onSubmit({
				name: value.name,
				shortName: value.shortName,
				description: value.description.trim() || undefined,
				category,
				gradeLevel,
			});
		},
		validators: {
			onSubmit: type({
				name: "string >= 1",
				shortName: "string >= 1",
				description: "string",
				category: SubjectCategorySchema.or("''"),
				gradeLevel: "string",
			}),
		},
	});

	useEffect(() => {
		if (open) {
			form.reset(defaultValues);
		}
	}, [open, defaultValues, form]);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="lg" aria-describedby={description ? undefined : undefined}>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
				</DialogHeader>

				<form.AppForm>
					<form.Form className="flex min-h-0 flex-1 flex-col">
						<DialogBody>
							{description && <DialogDescription>{description}</DialogDescription>}
							<form.AppField name="name">
								{(field) => <field.TextField label="Nama kelas *" placeholder="Contoh: Matematika Wajib" />}
							</form.AppField>
							<form.AppField name="shortName">
								{(field) => <field.TextField label="Singkatan *" placeholder="Contoh: MAT W" />}
							</form.AppField>
							<form.AppField name="description">
								{(field) => <field.TextField label="Deskripsi" optional placeholder="Deskripsi singkat kelas" />}
							</form.AppField>
							<form.AppField
								name="category"
								listeners={{
									onChange: ({ value }) => {
										if (value === "utbk") form.setFieldValue("gradeLevel", "");
									},
								}}
							>
								{(field) => (
									<field.SelectField label="Kategori" placeholder="Pilih kategori" options={SUBJECT_CATEGORY_OPTIONS} />
								)}
							</form.AppField>
							<form.Subscribe selector={(state) => state.values.category === "utbk"}>
								{(isUtbk) => (
									<form.AppField name="gradeLevel">
										{(field) => (
											<field.TextField
												label="Tingkat kelas"
												hint={isUtbk ? "Tidak berlaku untuk UTBK" : undefined}
												type="number"
												placeholder={isUtbk ? "Tidak perlu diisi untuk UTBK" : "Contoh: 10, 11, 12"}
												disabled={isUtbk}
											/>
										)}
									</form.AppField>
								)}
							</form.Subscribe>
						</DialogBody>

						<DialogFooter>
							<form.SubmitButton>{submitLabel}</form.SubmitButton>
						</DialogFooter>
					</form.Form>
				</form.AppForm>
			</DialogContent>
		</Dialog>
	);
}
