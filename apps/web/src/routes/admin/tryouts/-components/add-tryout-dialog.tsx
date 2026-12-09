import {
	type SubjectCategory,
	SubjectCategorySchema,
	type TryoutStatus as TryoutStatusValue,
	TryoutStatusSchema,
} from "@bimbelbeta/contract/common/enums";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { type } from "arktype";
import { useState } from "react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Typography } from "@/components/ui/typography";
import { localDateFromISO } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { TryoutStatusSelect } from "./tryout-status-select";

export function AddTryoutDialog({
	open,
	onOpenChange,
	onSuccess,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}) {
	type TryoutFormValues = {
		title: string;
		description: string;
		category: SubjectCategory;
		duration: number;
		status: TryoutStatusValue;
		startsAt: string;
		endsAt: string;
	};

	const [dateRange, setDateRange] = useState<[string, string] | null>(null);

	const defaultValues: TryoutFormValues = {
		title: "",
		description: "",
		category: "utbk",
		duration: 60,
		status: "draft",
		startsAt: "",
		endsAt: "",
	};

	const form = useForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			createMutation.mutate({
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
				category: SubjectCategorySchema,
				duration: "1 <= number <= 500",
				status: TryoutStatusSchema,
			}),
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
			<DialogTrigger asChild>
				<Button size="xs" className="ml-auto">
					Tambah tryout
				</Button>
			</DialogTrigger>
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
							<form.Field name="title">
								{(field) => (
									<AdminFieldRow label="Judul" htmlFor={field.name}>
										<div className="space-y-1">
											<Input
												id={field.name}
												value={field.state.value}
												onBlur={field.handleBlur}
												placeholder="Judul Tryoutmu..."
												onChange={(e) => field.handleChange(e.target.value)}
											/>
											{field.state.meta.errors.map((error) => (
												<Typography variant="caption" tone="destructive" key={error?.message}>
													{error?.message}
												</Typography>
											))}
										</div>
									</AdminFieldRow>
								)}
							</form.Field>

							<form.Field name="description">
								{(field) => (
									<AdminFieldRow label="Deskripsi" htmlFor={field.name}>
										<Textarea
											id={field.name}
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => field.handleChange(e.target.value)}
											placeholder="Deskripsi tryout..."
											rows={3}
										/>
									</AdminFieldRow>
								)}
							</form.Field>

							<form.Field name="category">
								{(field) => (
									<AdminFieldRow label="Kategori" htmlFor={field.name}>
										<Select
											value={field.state.value}
											onValueChange={(val) => field.handleChange(SubjectCategorySchema.assert(val))}
										>
											<SelectTrigger id={field.name} className="w-full">
												<SelectValue placeholder="Pilih kategori" />
											</SelectTrigger>
											<SelectContent>
												{Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => (
													<SelectItem key={value} value={value}>
														{label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</AdminFieldRow>
								)}
							</form.Field>

							<form.Field name="status">
								{(field) => (
									<AdminFieldRow label="Status" htmlFor={field.name}>
										<TryoutStatusSelect
											id={field.name}
											value={field.state.value}
											onChange={(val) => field.handleChange(val)}
										/>
									</AdminFieldRow>
								)}
							</form.Field>

							<AdminFieldRow label="Periode Tryout">
								<DateRangePicker value={dateRange} onValueChange={setDateRange} />
							</AdminFieldRow>
						</div>
					</div>

					<DialogFooter className="shrink-0">
						<form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
							{([canSubmit, isSubmitting]) => (
								<Button size="xs" isPending={isSubmitting} type="submit" disabled={!canSubmit || isSubmitting}>
									{"Tambah tryout"}
								</Button>
							)}
						</form.Subscribe>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
