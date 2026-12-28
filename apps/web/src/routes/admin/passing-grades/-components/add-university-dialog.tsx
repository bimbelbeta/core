import { generateSlug } from "@bimbelbeta/contract/utils";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { AdminCreateDialog } from "@/components/admin/admin-create-dialog";
import { ActionError } from "@/components/ui/action-error";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";
import {
	universityDetailsDefaults,
	universityDetailsFieldMap,
	UniversityDetailsFields,
	universityDetailsSchema,
} from "./university-fields";

const universitySchema = type({
	"...": universityDetailsSchema,
	name: "string >= 1",
	autoGenerateSlug: "boolean",
	slug: "string >= 1",
});

const defaultValues: typeof universitySchema.infer = {
	name: "",
	autoGenerateSlug: true,
	slug: "",
	...universityDetailsDefaults,
};

export function AddUniversityDialog({
	open,
	onOpenChange,
	onSuccess,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => Promise<void>;
}) {
	const [isDone, showDone] = useDone();
	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await createMutation.mutateAsync({
				name: value.name,
				slug: value.slug,
				logo: value.logo || undefined,
				description: value.description || undefined,
				location: value.location || undefined,
				website: value.website || undefined,
				rank: value.rank ?? undefined,
			});
		},
		validators: {
			onChange: universitySchema,
		},
	});

	const createMutation = useMutation(
		orpc.admin.university.universities.create.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Universitas ditambahkan");
				form.reset();
				onOpenChange(false);
			},
		}),
	);

	return (
		<AdminCreateDialog
			title="Tambah universitas"
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) createMutation.reset();
				onOpenChange(nextOpen);
			}}
		>
			<form.AppForm>
				<form.Form className={modalFormSurface}>
					<DialogBody>
						<form.AppField
							name="name"
							listeners={{
								onChange: ({ value }) => {
									if (form.getFieldValue("autoGenerateSlug")) form.setFieldValue("slug", generateSlug(value));
								},
							}}
						>
							{(field) => <field.TextField label="Nama" />}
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
									{(field) => <field.TextField label="Slug" disabled={autoGenerateSlug} />}
								</form.AppField>
							)}
						</form.Subscribe>
						<UniversityDetailsFields form={form} fields={universityDetailsFieldMap} />
					</DialogBody>

					<DialogFooter>
						<ActionError error={createMutation.error} />
						<form.SubmitButton isDone={isDone}>Tambah universitas</form.SubmitButton>
					</DialogFooter>
				</form.Form>
			</form.AppForm>
		</AdminCreateDialog>
	);
}
