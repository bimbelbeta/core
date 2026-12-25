import { generateSlug } from "@bimbelbeta/contract/utils";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

const optionalUrl = type("string.url | ''").configure({ message: "Masukkan URL lengkap, misalnya https://ui.ac.id" });

const universitySchema = type({
	name: "string >= 1",
	autoGenerateSlug: "boolean",
	slug: "string >= 1",
	logo: optionalUrl,
	description: "string",
	location: "string",
	website: optionalUrl,
	rank: "number | null",
});

const defaultValues: typeof universitySchema.infer = {
	name: "",
	autoGenerateSlug: true,
	slug: "",
	logo: "",
	description: "",
	location: "",
	website: "",
	rank: null,
};

export function AddUniversityDialog({
	open,
	onOpenChange,
	onSuccess,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}) {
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
			onSuccess: () => {
				toast.success("Universitas berhasil ditambahkan");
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
			<DialogTrigger render={<Button size="xs" className="ml-auto" />}>Tambah universitas</DialogTrigger>
			<DialogContent size="lg" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>Tambah universitas</DialogTitle>
				</DialogHeader>
				<form.AppForm>
					<form.Form className="flex min-h-0 flex-1 flex-col">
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
							<form.AppField name="logo">
								{(field) => <field.TextField label="Logo URL" placeholder="https://example.com/logo.png" />}
							</form.AppField>
							<form.AppField name="description">
								{(field) => <field.TextareaField label="Deskripsi" placeholder="Deskripsi universitas..." rows={3} />}
							</form.AppField>
							<form.AppField name="location">
								{(field) => <field.TextField label="Lokasi" placeholder="Jakarta, Indonesia" />}
							</form.AppField>
							<form.AppField name="website">
								{(field) => <field.TextField label="Website" placeholder="https://www.university.ac.id" />}
							</form.AppField>
							<form.AppField name="rank">
								{(field) => <field.NumberField label="Peringkat" placeholder="1" />}
							</form.AppField>
						</DialogBody>

						<DialogFooter>
							<form.SubmitButton>Tambah universitas</form.SubmitButton>
						</DialogFooter>
					</form.Form>
				</form.AppForm>
			</DialogContent>
		</Dialog>
	);
}
