import { generateSlug } from "@bimbelbeta/contract/utils";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";

const universitySchema = type({
	name: "string >= 1",
	autoGenerateSlug: "boolean",
	slug: "string >= 1",
	logo: "string.url | ''",
	description: "string",
	location: "string",
	website: "string.url | ''",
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
				toast.error(err.message);
			},
		}),
	);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogTrigger render={<Button size="xs" className="ml-auto" />}>Tambah universitas</DialogTrigger>
			<DialogContent size="lg" className="flex flex-col">
				<DialogHeader className="shrink-0">
					<DialogTitle>Tambah universitas</DialogTitle>
					<DialogDescription>Tambahkan universitas baru ke dalam sistem. Isi form di bawah ini.</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						form.handleSubmit();
					}}
					className="flex flex-1 flex-col gap-3"
				>
					<div className="-m-1 min-h-0 flex-1 overflow-y-auto p-1">
						<div className="grid gap-3">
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
								{(field) => <field.CheckboxField label="Autogenerate Slug" />}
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
						</div>
					</div>

					<DialogFooter className="shrink-0">
						<form.AppForm>
							<form.SubmitButton>Tambah universitas</form.SubmitButton>
						</form.AppForm>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
