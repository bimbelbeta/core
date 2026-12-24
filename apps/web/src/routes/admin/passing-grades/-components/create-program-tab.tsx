import { StudyProgramCategorySchema } from "@bimbelbeta/contract/common/enums";
import { generateSlug } from "@bimbelbeta/contract/utils";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { DialogFooter } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

interface CreateProgramTabProps {
	onProgramCreate: (program: { id: number; name: string }) => void;
}

const programSchema = type({
	name: "string >= 1",
	autoGenerateSlug: "boolean",
	slug: "string >= 1",
	description: "string",
	category: StudyProgramCategorySchema,
});

const defaultValues: typeof programSchema.infer = {
	name: "",
	autoGenerateSlug: true,
	slug: "",
	description: "",
	category: "SAINTEK",
};

const categoryOptions = [
	{ value: "SAINTEK", label: "SAINTEK" },
	{ value: "SOSHUM", label: "SOSHUM" },
];

export function CreateProgramTab({ onProgramCreate }: CreateProgramTabProps) {
	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await createMutation.mutateAsync({
				name: value.name,
				slug: value.slug,
				description: value.description || undefined,
				category: value.category,
			});
		},
		validators: {
			onChange: programSchema,
		},
	});

	const createMutation = useMutation(
		orpc.admin.university.studyPrograms.create.mutationOptions({
			onSuccess: (result) => {
				toast.success("Program studi baru berhasil dibuat");
				onProgramCreate({ id: result.id, name: form.getFieldValue("name") });
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	return (
		<form.AppForm>
			<form.Form className="space-y-3 pt-2">
				<form.AppField
					name="name"
					listeners={{
						onChange: ({ value }) => {
							if (form.getFieldValue("autoGenerateSlug")) form.setFieldValue("slug", generateSlug(value));
						},
					}}
				>
					{(field) => <field.TextField label="Nama program studi *" placeholder="Contoh: Teknik Informatika" />}
				</form.AppField>
				<form.AppField
					name="autoGenerateSlug"
					listeners={{
						onChange: ({ value }) => {
							if (value) form.setFieldValue("slug", generateSlug(form.getFieldValue("name")));
						},
					}}
				>
					{(field) => <field.CheckboxField label="Buat slug otomatis" />}
				</form.AppField>
				<form.Subscribe selector={(state) => state.values.autoGenerateSlug}>
					{(autoGenerateSlug) => (
						<form.AppField name="slug">
							{(field) => <field.TextField label="Slug" disabled={autoGenerateSlug} placeholder="teknik-informatika" />}
						</form.AppField>
					)}
				</form.Subscribe>
				<form.AppField name="category">
					{(field) => <field.SelectField label="Kategori *" placeholder="Pilih kategori" options={categoryOptions} />}
				</form.AppField>
				<form.AppField name="description">
					{(field) => <field.TextareaField label="Deskripsi" optional placeholder="Ringkasan program studi" rows={2} />}
				</form.AppField>

				<DialogFooter>
					<form.SubmitButton>Buat program studi</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
