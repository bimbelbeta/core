import { SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { useState } from "react";
import { AdminCreateDialog } from "@/components/admin/admin-create-dialog";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { ActionError } from "@/components/ui/action-error";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { localDateFromISO, localEndOfDayFromISO } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_OPTIONS } from "@/lib/schemas";
import { TryoutPeriodPicker } from "./tryout-period-picker";
import type { TryoutPeriod } from "./tryout-period-picker";

const tryoutSchema = type({
	title: "string >= 1",
	description: "string",
	category: SubjectCategorySchema,
});

const defaultValues: typeof tryoutSchema.infer = {
	title: "",
	description: "",
	category: "utbk",
};

const EMPTY_PERIOD: TryoutPeriod = { startsAt: null, endsAt: null };

export function AddTryoutDialog({
	open,
	onOpenChange,
	onSuccess,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => Promise<void>;
}) {
	const [isDone, showDone] = useDone();
	const [period, setPeriod] = useState(EMPTY_PERIOD);

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await createMutation.mutateAsync({
				title: value.title,
				description: value.description || undefined,
				category: value.category,
				startsAt: period.startsAt ? localDateFromISO(period.startsAt).toISOString() : undefined,
				endsAt: period.endsAt ? localEndOfDayFromISO(period.endsAt).toISOString() : undefined,
			});
		},
		validators: {
			onChange: tryoutSchema,
		},
	});

	const createMutation = useMutation(
		orpc.admin.tryout.create.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Tryout dibuat");
				form.reset();
				setPeriod(EMPTY_PERIOD);
				onOpenChange(false);
			},
		}),
	);

	return (
		<AdminCreateDialog
			title="Tambah tryout"
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) createMutation.reset();
				onOpenChange(nextOpen);
			}}
		>
			<form.AppForm>
				<form.Form className={modalFormSurface}>
					<DialogBody>
						<form.AppField name="title">
							{(field) => <field.TextField label="Judul" placeholder="Contoh: Tryout UTBK #1" />}
						</form.AppField>
						<form.AppField name="description">
							{(field) => <field.TextareaField label="Deskripsi" placeholder="Deskripsi tryout..." rows={3} />}
						</form.AppField>
						<form.AppField name="category">
							{(field) => (
								<field.SelectField label="Kategori" placeholder="Pilih kategori" options={SUBJECT_CATEGORY_OPTIONS} />
							)}
						</form.AppField>
						<AdminFieldRow label="Periode tryout">
							<TryoutPeriodPicker value={period} onChange={setPeriod} />
						</AdminFieldRow>
					</DialogBody>

					<DialogFooter>
						<ActionError error={createMutation.error} />
						<form.SubmitButton isDone={isDone}>Tambah tryout</form.SubmitButton>
					</DialogFooter>
				</form.Form>
			</form.AppForm>
		</AdminCreateDialog>
	);
}
