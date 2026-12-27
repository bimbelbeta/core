import { ProductVariantSchema } from "@bimbelbeta/contract/common/enums";
import type { ProductVariant } from "@bimbelbeta/contract/common/enums";
import { FloppyDiskIcon, XIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";
import { isSubscriptionVariant } from "@/lib/schemas";
import { months } from "../-utils";

interface ProductFormProps {
	initialData?: {
		id: string;
		name: string;
		slug: string;
		description: string | null;
		price: string;
		variant: ProductVariant;
		fixedExpiryMonth: number | null;
		fixedExpiryDay: number | null;
		durationDays: number | null;
		credits: number | null;
	};
	onSuccess: (productId: string) => void;
	onCancel?: () => void;
}

const variantOptions = [
	{ value: "credits", label: "Kredit", description: "Menambah saldo kredit tryout, tanpa kedaluwarsa" },
	{ value: "fixed_date", label: "Tanggal tetap", description: "Premium sampai tanggal yang sama setiap tahun" },
	{ value: "monthly", label: "Bulanan", description: "Premium selama jumlah hari sejak pembelian" },
];

const monthOptions = months.map((month) => ({ value: String(month.value), label: month.label }));

export function ProductForm({ initialData, onSuccess, onCancel }: ProductFormProps) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();
	const createMutation = useMutation(
		orpc.admin.products.create.mutationOptions({
			onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.admin.products.list.key() }),
		}),
	);

	const updateMutation = useMutation(
		orpc.admin.products.update.mutationOptions({
			onSuccess: async () => {
				await Promise.all([
					queryClient.invalidateQueries({ queryKey: orpc.admin.products.list.key() }),
					initialData
						? queryClient.invalidateQueries({
								queryKey: orpc.admin.products.find.queryKey({ input: { productId: initialData.id } }),
							})
						: undefined,
				]);
				await showDone("Produk diperbarui");
			},
		}),
	);

	const initialPrice = initialData ? Number(initialData.price) : null;

	const form = useAppForm({
		defaultValues: {
			name: initialData?.name ?? "",
			slug: initialData?.slug ?? "",
			description: initialData?.description ?? "",
			price: initialPrice,
			variant: initialData?.variant ?? "credits",
			fixedExpiryMonth: String(initialData?.fixedExpiryMonth ?? 1),
			fixedExpiryDay: initialData?.fixedExpiryDay ?? 1,
			durationDays: initialData?.durationDays ?? 30,
			credits: initialData?.credits ?? 1,
		},
		onSubmit: async ({ value }) => {
			const input = {
				name: value.name.trim(),
				slug: value.slug.trim() || undefined,
				description: value.description.trim() || null,
				price: String(value.price),
				type: isSubscriptionVariant(value.variant) ? ("subscription" as const) : ("product" as const),
				variant: value.variant,
				fixedExpiryMonth: value.variant === "fixed_date" ? Number(value.fixedExpiryMonth) : undefined,
				fixedExpiryDay: value.variant === "fixed_date" ? value.fixedExpiryDay : undefined,
				durationDays: value.variant === "monthly" ? value.durationDays : undefined,
				credits: value.variant === "credits" ? value.credits : undefined,
			};

			if (initialData) {
				await updateMutation.mutateAsync({ productId: initialData.id, ...input });
				onSuccess(initialData.id);
			} else {
				const created = await createMutation.mutateAsync(input);
				onSuccess(created.id);
			}
		},
		validators: {
			onChange: type({
				name: "string >= 1",
				price: type("number >= 0").configure({ message: "Isi harga produk" }),
				variant: ProductVariantSchema,
				"credits?": "number | null",
				"durationDays?": "number | null",
				"fixedExpiryDay?": "number | null",
			}).narrow((data, ctx) => {
				if (data.variant === "credits" && (typeof data.credits !== "number" || data.credits < 1)) {
					return ctx.reject({
						path: ["credits"],
						message: "Jumlah kredit minimal 1",
					});
				}
				if (data.variant === "monthly" && (typeof data.durationDays !== "number" || data.durationDays < 1)) {
					return ctx.reject({
						path: ["durationDays"],
						message: "Durasi minimal 1 hari",
					});
				}
				if (
					data.variant === "fixed_date" &&
					(typeof data.fixedExpiryDay !== "number" || data.fixedExpiryDay < 1 || data.fixedExpiryDay > 31)
				) {
					return ctx.reject({
						path: ["fixedExpiryDay"],
						message: "Tanggal berakhir harus antara 1 sampai 31",
					});
				}
				return true;
			}),
		},
	});

	return (
		<form.AppForm>
			<UnsavedChangesGuard hasChanges={() => !form.state.isDefaultValue} />
			<form.Form className="flex flex-col gap-4">
				<form.AppField name="name">
					{(field) => <field.TextField label="Nama produk" placeholder="Contoh: Paket Premium" />}
				</form.AppField>
				<form.AppField name="slug">
					{(field) => (
						<field.TextField
							label="Slug"
							hint="Kosongkan untuk dibuat otomatis dari nama."
							optional
							placeholder="Contoh: paket-premium"
						/>
					)}
				</form.AppField>
				<form.AppField name="description">
					{(field) => <field.TextareaField label="Deskripsi" placeholder="Deskripsi produk..." rows={4} />}
				</form.AppField>
				<form.AppField name="price">
					{(field) => <field.NumberField label="Harga (IDR)" min={0} placeholder="100.000" />}
				</form.AppField>

				<Separator />

				<form.AppField name="variant">
					{(field) => <field.SelectField label="Tipe" options={variantOptions} />}
				</form.AppField>
				<form.Subscribe selector={(state) => state.values.variant}>
					{(variant) => (
						<>
							{variant === "credits" && (
								<form.AppField name="credits">
									{(field) => <field.NumberField label="Jumlah kredit" min={1} />}
								</form.AppField>
							)}
							{variant === "fixed_date" && (
								<>
									<form.AppField name="fixedExpiryMonth">
										{(field) => <field.SelectField label="Bulan berakhir" options={monthOptions} />}
									</form.AppField>
									<form.AppField name="fixedExpiryDay">
										{(field) => <field.NumberField label="Tanggal berakhir" min={1} max={31} />}
									</form.AppField>
								</>
							)}
							{variant === "monthly" && (
								<form.AppField name="durationDays">
									{(field) => <field.NumberField label="Durasi (hari)" min={1} />}
								</form.AppField>
							)}
						</>
					)}
				</form.Subscribe>

				<Separator />

				<div className="flex flex-wrap items-center justify-end gap-2">
					<ActionError error={initialData ? updateMutation.error : createMutation.error} className="mr-auto" />
					{onCancel && (
						<Button type="button" variant="outline" size="xs" onClick={onCancel}>
							<XIcon className="size-3.5" />
							Batal
						</Button>
					)}
					<form.SubmitButton isDone={isDone} icon={initialData ? <FloppyDiskIcon className="size-3.5" /> : undefined}>
						{initialData ? "Simpan perubahan" : "Buat produk"}
					</form.SubmitButton>
				</div>
			</form.Form>
		</form.AppForm>
	);
}
