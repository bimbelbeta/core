import { TryoutCategorySchema, TryoutStatusSchema } from "@bimbelbeta/contract/common/enums";
import type { TryoutStatus as TryoutStatusValue } from "@bimbelbeta/contract/common/enums";
import { ArrowCounterClockwiseIcon, FloppyDiskIcon } from "@phosphor-icons/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { type } from "arktype";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdminFieldRow, AdminFormShell, AdminSection } from "@/components/admin/admin-page";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import { Button } from "@/components/ui/button";
import { toISODate } from "@/components/ui/date-picker";
import { useAppForm } from "@/hooks/use-app-form";
import { localDateFromISO, localEndOfDayFromISO } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import { SUBJECT_CATEGORY_OPTIONS } from "@/lib/schemas";
import { canPublish } from "../../-utils/can-publish";
import { TryoutPeriodPicker } from "../../../-components/tryout-period-picker";
import type { TryoutPeriod } from "../../../-components/tryout-period-picker";
import { TryoutStatusSelect } from "../../../-components/tryout-status-select";
import { usePublishCheck } from "../../../-hooks/use-publish-check";
import { PublishBlockedDialog } from "../publish-blocked-dialog";
import { PublishWarningsDialog } from "../publish-warnings-dialog";

interface TryoutSettingsTabProps {
	tryout: Pick<
		BodyOutputs["admin"]["tryout"]["find"]["tryout"],
		"id" | "title" | "description" | "category" | "status" | "startsAt" | "endsAt"
	>;
	onUpdate: () => Promise<void>;
}

const statusHints: Record<TryoutStatusValue, string> = {
	published: "Tryout terlihat oleh pengguna",
	archived: "Tryout disembunyikan sementara",
	draft: "Tryout masih dalam pengembangan",
};

export function TryoutSettingsTab({ tryout, onUpdate }: TryoutSettingsTabProps) {
	const formValues = useMemo(() => {
		const period: TryoutPeriod = {
			startsAt: toISODate(tryout.startsAt) ?? null,
			endsAt: toISODate(tryout.endsAt) ?? null,
		};
		return {
			title: tryout.title,
			description: tryout.description ?? "",
			category: tryout.category,
			status: tryout.status,
			period,
		};
	}, [tryout.category, tryout.description, tryout.endsAt, tryout.startsAt, tryout.status, tryout.title]);

	const { data, refetch } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryout.id } }));
	const [isBlockedOpen, setIsBlockedOpen] = useState(false);
	const { confirmPublish, isChecking, review } = usePublishCheck(tryout.id);

	const showPublishBlocked = () => {
		form.setFieldValue("status", tryout.status);
		setIsBlockedOpen(true);
	};

	const updateMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({
			meta: saveStatusMeta,
			onSuccess: onUpdate,
			onError: async (_error, { status }) => {
				if (status !== "published" || tryout.status === "published") return;
				const { data: latest } = await refetch();
				if (latest && !canPublish(latest.subtests)) showPublishBlocked();
			},
		}),
	);

	const form = useAppForm({
		defaultValues: formValues,
		onSubmit: async ({ value }) => {
			const isPublishing = value.status === "published" && tryout.status !== "published";
			if (isPublishing && data && !canPublish(data.subtests)) {
				showPublishBlocked();
				return;
			}
			const changes = {
				id: tryout.id,
				title: value.title,
				description: value.description,
				category: value.category,
				startsAt: value.period.startsAt ? localDateFromISO(value.period.startsAt).toISOString() : "",
				endsAt: value.period.endsAt ? localEndOfDayFromISO(value.period.endsAt).toISOString() : "",
			};
			if (isPublishing) {
				// Saved before the check, so leaving to fix a question loses nothing and publishing later keeps the schedule.
				await updateMutation.mutateAsync({ ...changes, status: tryout.status });
				const onDecline = () => form.setFieldValue("status", tryout.status);
				if (!(await confirmPublish({ onDecline }))) return;
			}
			await updateMutation.mutateAsync({ ...changes, status: value.status });
		},
		validators: {
			onChange: type({
				title: "string >= 1",
				"description?": "string",
				category: TryoutCategorySchema,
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
			prev.status !== formValues.status ||
			prev.period.startsAt !== formValues.period.startsAt ||
			prev.period.endsAt !== formValues.period.endsAt;

		if (hasChanged) {
			prevFormValuesRef.current = formValues;
			// Publishing from the page header changes only the status, so the other edits stay.
			const isPublishedFromHeader =
				prev.status !== formValues.status &&
				prev.title === formValues.title &&
				prev.description === formValues.description &&
				form.state.values.status !== formValues.status;
			if (isPublishedFromHeader) form.setFieldValue("status", formValues.status);
			else form.reset(formValues);
		}
	}, [form, formValues]);

	return (
		<form.AppForm>
			<UnsavedChangesGuard hasChanges={() => !form.state.isDefaultValue} />
			<PublishBlockedDialog tryoutId={tryout.id} open={isBlockedOpen} onOpenChange={setIsBlockedOpen} />
			<PublishWarningsDialog tryoutId={tryout.id} review={review} isRetrying={isChecking} />
			<form.Form>
				<AdminSection title="Pengaturan tryout" description="Kelola informasi dasar, klasifikasi, dan jadwal tryout">
					<AdminFormShell>
						<fieldset disabled={isChecking} className="flex min-w-0 flex-col gap-4">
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

							<form.Field name="period">
								{(field) => (
									<AdminFieldRow
										label="Periode tryout"
										optional
										hint="Kosongkan untuk membuat tryout tersedia segera atau tanpa batas waktu"
									>
										<TryoutPeriodPicker value={field.state.value} onChange={field.handleChange} />
									</AdminFieldRow>
								)}
							</form.Field>
							<form.Subscribe
								selector={(state) => ({
									isDirty: !state.isDefaultValue,
									isSubmitting: state.isSubmitting,
								})}
							>
								{({ isDirty, isSubmitting }) => (
									<div className="flex items-center justify-end gap-1">
										<Button type="button" variant="outline" size="xs" disabled={!isDirty} onClick={() => form.reset()}>
											<ArrowCounterClockwiseIcon className="size-3.5" />
											Batalkan
										</Button>
										<Button type="submit" size="xs" isPending={isSubmitting} disabled={!isDirty}>
											<FloppyDiskIcon className="size-3.5" />
											Simpan perubahan
										</Button>
									</div>
								)}
							</form.Subscribe>
						</fieldset>
					</AdminFormShell>
				</AdminSection>
			</form.Form>
		</form.AppForm>
	);
}
