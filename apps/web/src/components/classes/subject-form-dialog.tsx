import { type SubjectCategory, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { useForm } from "@tanstack/react-form";
import { type } from "arktype";
import { useEffect } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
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
	description: string;
	defaultValues: SubjectFormValues;
	defaultCategory?: SubjectCategory | "all";
	isPending: boolean;
	onSubmit: (payload: SubjectSubmitPayload) => void;
}

export function SubjectFormDialog({
	open,
	onOpenChange,
	title,
	description,
	defaultValues,
	defaultCategory,
	isPending,
	onSubmit,
}: SubjectFormDialogProps) {
	const form = useForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			const category = value.category && isValidCategory(value.category) ? value.category : undefined;

			let gradeLevel: number | undefined;
			if (value.gradeLevel.trim()) {
				const parsed = Number.parseInt(value.gradeLevel.trim(), 10);
				if (Number.isNaN(parsed)) {
					toast.error("Grade level harus berupa angka");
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

			onSubmit({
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

	const isUtbk = form.state.values.category === "utbk" || (!form.state.values.category && defaultCategory === "utbk");

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="lg">
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={(e) => {
						e.preventDefault();
						form.handleSubmit();
					}}
					className="space-y-3"
				>
					<form.Field name="name">
						{(field) => (
							<SubjectTextField
								label="Nama Kelas *"
								name={field.name}
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={field.handleChange}
								placeholder="Contoh: Matematika Wajib"
								errors={field.state.meta.errors}
							/>
						)}
					</form.Field>

					<form.Field name="shortName">
						{(field) => (
							<SubjectTextField
								label="Singkatan *"
								name={field.name}
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={field.handleChange}
								placeholder="Contoh: MAT W"
								errors={field.state.meta.errors}
							/>
						)}
					</form.Field>

					<form.Field name="description">
						{(field) => (
							<AdminFieldRow label="Deskripsi" htmlFor={field.name} optional>
								<Input
									id={field.name}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
									placeholder="Deskripsi singkat kelas"
								/>
							</AdminFieldRow>
						)}
					</form.Field>

					<form.Field name="category">
						{(field) => (
							<AdminFieldRow label="Kategori" htmlFor={field.name}>
								<Select
									value={field.state.value || ""}
									onValueChange={(value) => {
										if (isValidCategory(value) || value === "") {
											field.handleChange(value);
										}
										if (value === "utbk") {
											form.setFieldValue("gradeLevel", "");
										}
									}}
								>
									<SelectTrigger id={field.name} className="w-full">
										<SelectValue placeholder="Pilih kategori" />
									</SelectTrigger>
									<SelectContent>
										{Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => (
											<SelectItem key={value} value={value}>
												{label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</AdminFieldRow>
						)}
					</form.Field>

					<form.Field name="gradeLevel">
						{(field) => (
							<AdminFieldRow
								label="Grade Level"
								htmlFor={field.name}
								hint={isUtbk ? "Tidak berlaku untuk UTBK" : undefined}
							>
								<Input
									id={field.name}
									type="number"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
									placeholder={isUtbk ? "Tidak perlu diisi untuk UTBK" : "Contoh: 10, 11, 12"}
									disabled={isUtbk}
								/>
							</AdminFieldRow>
						)}
					</form.Field>

					<DialogFooter>
						<form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
							{([canSubmit, isSubmitting]) => (
								<Button
									size="xs"
									isPending={isSubmitting || isPending}
									type="submit"
									disabled={!canSubmit || isSubmitting || isPending}
								>
									{"Simpan"}
								</Button>
							)}
						</form.Subscribe>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function SubjectTextField({
	label,
	name,
	value,
	onBlur,
	onChange,
	placeholder,
	errors,
}: {
	label: string;
	name: string;
	value: string;
	onBlur: () => void;
	onChange: (value: string) => void;
	placeholder: string;
	errors: ReadonlyArray<{ message?: string } | undefined>;
}) {
	return (
		<AdminFieldRow label={label} htmlFor={name}>
			<div className="space-y-1">
				<Input
					id={name}
					value={value}
					onBlur={onBlur}
					onChange={(e) => onChange(e.target.value)}
					placeholder={placeholder}
				/>
				{errors.map((error) => (
					<Typography variant="caption" tone="destructive" key={error?.message ?? String(error)}>
						{error?.message ?? String(error)}
					</Typography>
				))}
			</div>
		</AdminFieldRow>
	);
}
