import { type } from "arktype";
import { withFieldGroup } from "@/hooks/use-app-form";

export const categoryOptions = [
	{ value: "SAINTEK", label: "SAINTEK" },
	{ value: "SOSHUM", label: "SOSHUM" },
];

export const NO_ACCREDITATION = "none";

const accreditationOptions = [
	{ value: NO_ACCREDITATION, label: "-" },
	...["Unggul", "A", "B", "C", "Baik Sekali", "Baik"].map((value) => ({ value, label: value })),
];

export const programDetailsSchema = type({
	tuition: "number | null",
	capacity: "number | null",
	accreditation: "string",
	averageScore: type("number | null").narrow(
		(score, ctx) => score !== null || ctx.reject({ message: "Isi skor rata-rata" }),
	),
});

export const programDetailsDefaults: typeof programDetailsSchema.infer = {
	tuition: null,
	capacity: null,
	accreditation: NO_ACCREDITATION,
	averageScore: null,
};

export const programDetailsFieldMap = {
	tuition: "tuition",
	capacity: "capacity",
	accreditation: "accreditation",
	averageScore: "averageScore",
} as const;

export const ProgramDetailsFields = withFieldGroup({
	defaultValues: programDetailsDefaults,
	render: function ProgramDetailsFields({ group }) {
		return (
			<>
				<group.AppField name="tuition">
					{(field) => <field.NumberField label="Biaya (Rp)" optional min={0} placeholder="5.000.000" />}
				</group.AppField>
				<group.AppField name="capacity">
					{(field) => <field.NumberField label="Kapasitas" optional min={0} placeholder="100" />}
				</group.AppField>
				<group.AppField name="accreditation">
					{(field) => (
						<field.SelectField label="Akreditasi" optional placeholder="Pilih..." options={accreditationOptions} />
					)}
				</group.AppField>
				<group.AppField name="averageScore">
					{(field) => <field.NumberField label="Skor rata-rata" min={0} placeholder="500" />}
				</group.AppField>
			</>
		);
	},
});
