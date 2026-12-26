import { type } from "arktype";
import { withFieldGroup } from "@/hooks/use-app-form";

const optionalUrl = type("string.url | ''").configure({ message: "Masukkan URL lengkap, misalnya https://ui.ac.id" });

export const universityDetailsSchema = type({
	logo: optionalUrl,
	description: "string",
	location: "string",
	website: optionalUrl,
	rank: "number | null",
});

export const universityDetailsDefaults: typeof universityDetailsSchema.infer = {
	logo: "",
	description: "",
	location: "",
	website: "",
	rank: null,
};

export const universityDetailsFieldMap = {
	logo: "logo",
	description: "description",
	location: "location",
	website: "website",
	rank: "rank",
} as const;

export const UniversityDetailsFields = withFieldGroup({
	defaultValues: universityDetailsDefaults,
	render: function UniversityDetailsFields({ group }) {
		return (
			<>
				<group.AppField name="logo">
					{(field) => <field.TextField label="Logo URL" placeholder="https://example.com/logo.png" />}
				</group.AppField>
				<group.AppField name="description">
					{(field) => <field.TextareaField label="Deskripsi" placeholder="Deskripsi universitas..." rows={3} />}
				</group.AppField>
				<group.AppField name="location">
					{(field) => <field.TextField label="Lokasi" placeholder="Jakarta, Indonesia" />}
				</group.AppField>
				<group.AppField name="website">
					{(field) => <field.TextField label="Website" placeholder="https://www.university.ac.id" />}
				</group.AppField>
				<group.AppField name="rank">
					{(field) => <field.NumberField label="Peringkat" placeholder="1" />}
				</group.AppField>
			</>
		);
	},
});
