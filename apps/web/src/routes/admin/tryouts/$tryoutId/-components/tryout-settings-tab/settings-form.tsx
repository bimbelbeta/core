import {
	type SubjectCategory,
	SubjectCategorySchema,
	type TryoutStatus as TryoutStatusValue,
	TryoutStatusSchema,
} from "@bimbelbeta/contract/common/enums";
import { ArrowCounterClockwiseIcon, FloppyDiskIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdminFieldRow, AdminFormShell, AdminSection } from "@/components/admin/admin-page";
import { Button } from "@/components/ui/button";
import { DateRangePicker, toISODate } from "@/components/ui/date-picker";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { localDateFromISO } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_OPTIONS } from "@/lib/schemas";
import { TryoutStatusSelect } from "../../../-components/tryout-status-select";
import { FormStateNotifier, type TryoutSettingsFormState } from "./form-state";

interface TryoutSettingsTabProps {
	tryout: {
		id: number;
		title: string;
		description: string | null;
		category: SubjectCategory;
		status: TryoutStatusValue;
		startsAt: Date | null;
		endsAt: Date | null;
	};
	onUpdate: () => void;
	onFormStateChange?: (state: TryoutSettingsFormState) => void;
}

const statusHints: Record<TryoutStatusValue, string> = {
	published: "Tryout terlihat oleh pengguna",
	archived: "Tryout disembunyikan sementara",
	draft: "Tryout masih dalam pengembangan",
};

export function TryoutSettingsTab({ tryout, onUpdate, onFormStateChange }: TryoutSettingsTabProps) {
	const formValues = useMemo(
		() => ({
			title: tryout.title,
			description: tryout.description ?? "",
			category: tryout.category,
			status: tryout.status,
		}),
		[tryout.category, tryout.description, tryout.status, tryout.title],
	);

	const [dateRange, setDateRange] = useState<[string, string] | null>(() => {
		const startsAt = toISODate(tryout.startsAt ? new Date(tryout.startsAt) : null);
		const endsAt = toISODate(tryout.endsAt ? new Date(tryout.endsAt) : null);
		return startsAt && endsAt ? [startsAt, endsAt] : null;
	});

	const updateMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({
			onSuccess: () => {
				toast.success("Tryout berhasil diperbarui");
				onUpdate();
			},
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	const form = useAppForm({
		defaultValues: formValues,
		onSubmit: async ({ value }) => {
			await updateMutation.mutateAsync({
				id: tryout.id,
				title: value.title,
				description: value.description || undefined,
				category: value.category,
				status: value.status,
				startsAt: dateRange ? localDateFromISO(dateRange[0]).toISOString() : undefined,
				endsAt: dateRange ? localDateFromISO(dateRange[1]).toISOString() : undefined,
			});
		},
		validators: {
			onChange: type({
				title: "string >= 1",
				"description?": "string",
				category: SubjectCategorySchema,
				status: TryoutStatusSchema,
			}),
		},
	});

	const prevFormValuesRef = useRef(formValues);

	useEffect(() => {
		const prev = prevFormValuesRef.current;
		const hasChanged =
			prev.title !== formValues.title ||
			prev.description !== formValues.description ||
			prev.category !== formValues.category ||
			prev.status !== formValues.status;

		if (hasChanged) {
			prevFormValuesRef.current = formValues;
			form.reset(formValues);
		}
	}, [form, formValues]);

	return (
		<form.AppForm>
			<form.Form id="tryout-settings-form">
				<form.Subscribe
					selector={(state) => ({
						isDirty: state.isDirty,
						canSubmit: state.canSubmit,
						isSubmitting: state.isSubmitting,
					})}
				>
					{(state) => <FormStateNotifier state={state} onFormStateChange={onFormStateChange} />}
				</form.Subscribe>
				<AdminSection title="Pengaturan tryout" description="Kelola informasi dasar, klasifikasi, dan jadwal tryout">
					<AdminFormShell>
						<div className="flex flex-col gap-4">
							<form.AppField name="title">
								{(field) => <field.TextField label="Judul" placeholder="Masukkan judul tryout" />}
							</form.AppField>
							<form.AppField name="category">
								{(field) => (
									<field.SelectField
										label="Kategori"
										hint="Menentukan target jenjang pendidikan"
										placeholder="Pilih kategori"
										options={SUBJECT_CATEGORY_OPTIONS}
									/>
								)}
							</form.AppField>
							<form.AppField name="description">
								{(field) => (
									<field.TextareaField label="Deskripsi" optional placeholder="Deskripsikan tryout ini" rows={3} />
								)}
							</form.AppField>
							<form.AppField name="status">
								{(field) => (
									<AdminFieldRow label="Status" htmlFor={field.name} hint={statusHints[field.state.value]}>
										<TryoutStatusSelect id={field.name} value={field.state.value} onChange={field.handleChange} />
									</AdminFieldRow>
								)}
							</form.AppField>

							<AdminFieldRow
								label="Periode tryout"
								optional
								hint="Kosongkan untuk membuat tryout tersedia segera atau tanpa batas waktu"
							>
								<DateRangePicker value={dateRange} onValueChange={setDateRange} />
							</AdminFieldRow>
							<div className="flex items-center justify-end gap-1">
								<Button
									type="button"
									variant="outline"
									size="xs"
									disabled={!form.state.isDirty}
									onClick={() => form.reset()}
								>
									<ArrowCounterClockwiseIcon className="size-3.5" />
									Batalkan
								</Button>
								<Button type="submit" size="xs" isPending={form.state.isSubmitting} disabled={!form.state.isDirty}>
									<FloppyDiskIcon className="size-3.5" />
									Simpan
								</Button>
							</div>
						</div>
					</AdminFormShell>
				</AdminSection>
			</form.Form>
		</form.AppForm>
	);
}
