import { SubjectCategorySchema, TryoutStatusSchema } from "@bimbelbeta/contract/common/enums";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-picker";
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
import { localDateFromISO } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_OPTIONS } from "@/lib/schemas";
import { TryoutStatusSelect } from "./tryout-status-select";

const tryoutSchema = type({
	title: "string >= 1",
	description: "string",
	category: SubjectCategorySchema,
	status: TryoutStatusSchema,
});

const defaultValues: typeof tryoutSchema.infer = {
	title: "",
	description: "",
	category: "utbk",
	status: "draft",
};

export function AddTryoutDialog({
	open,
	onOpenChange,
	onSuccess,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}) {
	const [dateRange, setDateRange] = useState<[string, string] | null>(null);

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await createMutation.mutateAsync({
				title: value.title,
				description: value.description || undefined,
				category: value.category,
				status: value.status,
				startsAt: dateRange ? localDateFromISO(dateRange[0]).toISOString() : undefined,
				endsAt: dateRange ? localDateFromISO(dateRange[1]).toISOString() : undefined,
			});
		},
		validators: {
			onChange: tryoutSchema,
		},
	});

	const createMutation = useMutation(
		orpc.admin.tryout.create.mutationOptions({
			onSuccess: () => {
				toast.success("Tryout berhasil dibuat");
				form.reset();
				setDateRange(null);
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
			<DialogTrigger render={<Button size="xs" className="ml-auto" />}>Tambah tryout</DialogTrigger>
			<DialogContent size="lg" className="flex flex-col">
				<DialogHeader className="shrink-0">
					<DialogTitle>Tambah tryout</DialogTitle>
					<DialogDescription>Tambahkan tryout baru ke dalam sistem. Isi form di bawah ini.</DialogDescription>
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
							<form.AppField name="title">
								{(field) => <field.TextField label="Judul" placeholder="Judul Tryoutmu..." />}
							</form.AppField>
							<form.AppField name="description">
								{(field) => <field.TextareaField label="Deskripsi" placeholder="Deskripsi tryout..." rows={3} />}
							</form.AppField>
							<form.AppField name="category">
								{(field) => (
									<field.SelectField label="Kategori" placeholder="Pilih kategori" options={SUBJECT_CATEGORY_OPTIONS} />
								)}
							</form.AppField>
							<form.AppField name="status">
								{(field) => (
									<AdminFieldRow label="Status" htmlFor={field.name}>
										<TryoutStatusSelect id={field.name} value={field.state.value} onChange={field.handleChange} />
									</AdminFieldRow>
								)}
							</form.AppField>
							<AdminFieldRow label="Periode Tryout">
								<DateRangePicker value={dateRange} onValueChange={setDateRange} />
							</AdminFieldRow>
						</div>
					</div>

					<DialogFooter className="shrink-0">
						<form.AppForm>
							<form.SubmitButton>Tambah tryout</form.SubmitButton>
						</form.AppForm>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
