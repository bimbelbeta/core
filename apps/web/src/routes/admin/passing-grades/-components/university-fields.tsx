import { type } from "arktype";
import { useState } from "react";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Typography } from "@/components/ui/typography";
import { withFieldGroup } from "@/hooks/use-app-form";
import { useDebounceValue } from "@/hooks/use-debounce-value";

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
					{(field) => (
						<field.TextField
							label="Logo URL"
							placeholder="https://example.com/logo.png"
							hint={<LogoPreview url={field.state.value} />}
						/>
					)}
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

function LogoPreview({ url }: { url: string }) {
	const logo = useDebounceValue(url, 300);
	const [failedLogo, setFailedLogo] = useState<string | null>(null);

	if (!logo || !optionalUrl.allows(logo)) return null;

	return (
		<span className="flex items-center gap-3">
			<UniversityLogo logo={logo} onLoadingStatusChange={(status) => setFailedLogo(status === "error" ? logo : null)} />
			{failedLogo === logo && (
				<Typography as="span" variant="caption" tone="destructive">
					Logo gagal dimuat. Tempel tautan langsung ke file gambar.
				</Typography>
			)}
		</span>
	);
}
