import { type } from "arktype";
import { useId, useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { UniversityLogo } from "@/components/shared/university-logo";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
						<LogoField
							name={field.name}
							value={field.state.value}
							errors={field.state.meta.isTouched ? field.state.meta.errors : []}
							onBlur={field.handleBlur}
							onChange={field.handleChange}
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

function LogoField({
	name,
	value,
	errors,
	onBlur,
	onChange,
}: {
	name: string;
	value: string;
	errors: readonly unknown[];
	onBlur: () => void;
	onChange: (value: string) => void;
}) {
	const debouncedUrl = useDebounceValue(value, 300);
	const logo = debouncedUrl && optionalUrl.allows(debouncedUrl) ? debouncedUrl : null;
	const [failedLogo, setFailedLogo] = useState<string | null>(null);
	const hintId = useId();
	const isInvalid = errors.length > 0;
	const hasFailed = logo !== null && failedLogo === logo;

	return (
		<AdminFieldRow label="URL logo" name={name} invalid={isInvalid}>
			<div className="flex flex-col gap-1.5">
				<div className="flex items-center gap-2">
					<UniversityLogo
						logo={logo}
						className="size-9"
						onLoadingStatusChange={(status) => setFailedLogo(status === "error" ? logo : null)}
					/>
					<Input
						id={name}
						value={value}
						placeholder="https://example.com/logo.png"
						aria-describedby={isInvalid ? undefined : hintId}
						onBlur={onBlur}
						onChange={(event) => onChange(event.target.value)}
					/>
				</div>
				{isInvalid ? (
					<FieldError errors={errors} />
				) : (
					<Typography id={hintId} variant="caption" tone={hasFailed ? "destructive" : "muted"} aria-live="polite">
						{hasFailed ? "Gagal dimuat. Pakai tautan file gambar." : "Tautan langsung ke file gambar"}
					</Typography>
				)}
			</div>
		</AdminFieldRow>
	);
}
