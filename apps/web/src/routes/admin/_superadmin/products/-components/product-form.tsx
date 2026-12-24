import { ProductTypeSchema, ProductVariantSchema } from "@bimbelbeta/contract/common/enums";
import type { ProductType, ProductVariant } from "@bimbelbeta/contract/common/enums";
import { FloppyDiskIcon, XIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { months } from "../-utils";

interface ProductFormProps {
	initialData?: {
		id: string;
		name: string;
		slug: string;
		description: string | null;
		price: string;
		type: ProductType;
		variant: ProductVariant;
		fixedExpiryMonth: number | null;
		fixedExpiryDay: number | null;
		durationDays: number | null;
		credits: number | null;
	};
	onSuccess: (productId: string) => void;
	onCancel?: () => void;
}

const typeOptions = [
	{ value: "subscription", label: "Langganan" },
	{ value: "product", label: "Produk" },
];

const subscriptionVariantOptions = [
	{ value: "monthly", label: "Bulanan" },
	{ value: "fixed_date", label: "Tanggal tetap" },
];

const productVariantOptions = [{ value: "credits", label: "Kredit" }];

const monthOptions = months.map((month) => ({ value: String(month.value), label: month.label }));

export function ProductForm({ initialData, onSuccess, onCancel }: ProductFormProps) {
	const queryClient = useQueryClient();
	const createMutation = useMutation(
		orpc.admin.products.create.mutationOptions({
			onSuccess: (data) => {
				void queryClient.invalidateQueries({ queryKey: orpc.admin.products.list.key() });
				toast.success(data.message);
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const updateMutation = useMutation(
		orpc.admin.products.update.mutationOptions({
			onSuccess: (data) => {
				void queryClient.invalidateQueries({ queryKey: orpc.admin.products.list.key() });
				if (initialData) {
					void queryClient.invalidateQueries({
						queryKey: orpc.admin.products.find.queryKey({ input: { productId: initialData.id } }),
					});
				}
				toast.success(data.message);
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const form = useAppForm({
		defaultValues: {
			name: initialData?.name ?? "",
			slug: initialData?.slug ?? "",
			description: initialData?.description ?? "",
			price: initialData?.price ?? "",
			type: initialData?.type ?? "product",
			variant: initialData?.variant ?? (initialData?.type === "subscription" ? "monthly" : "credits"),
			fixedExpiryMonth: String(initialData?.fixedExpiryMonth ?? 1),
			fixedExpiryDay: initialData?.fixedExpiryDay ?? 1,
			durationDays: initialData?.durationDays ?? 30,
			credits: initialData?.credits ?? 1,
		},
		onSubmit: async ({ value }) => {
			const input = {
				name: value.name.trim(),
				slug: value.slug.trim() || undefined,
				description: value.description.trim() || undefined,
				price: value.price.trim(),
				type: value.type,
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
				price: "string >= 1",
				type: ProductTypeSchema,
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
						message: "Tanggal expired harus antara 1 sampai 31",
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
					{(field) => <field.TextField label="Nama produk" placeholder="Contoh: Premium Package" />}
				</form.AppField>
				<form.AppField name="slug">
					{(field) => (
						<field.TextField
							label="Slug"
							hint="Kosongkan untuk dibuat otomatis dari nama."
							optional
							placeholder="Contoh: premium-package"
						/>
					)}
				</form.AppField>
				<form.AppField name="description">
					{(field) => <field.TextareaField label="Deskripsi" placeholder="Deskripsi produk..." rows={4} />}
				</form.AppField>
				<form.AppField name="price">
					{(field) => <field.TextField label="Harga (IDR)" type="number" placeholder="Contoh: 100000" />}
				</form.AppField>

				<Separator />

				<form.AppField
					name="type"
					listeners={{
						onChange: ({ value }) => form.setFieldValue("variant", value === "subscription" ? "monthly" : "credits"),
					}}
				>
					{(field) => <field.SelectField label="Tipe" options={typeOptions} />}
				</form.AppField>
				<form.Subscribe selector={(state) => state.values.type}>
					{(productType) => (
						<form.AppField name="variant">
							{(field) => (
								<field.SelectField
									label="Varian"
									disabled={productType !== "subscription"}
									options={productType === "subscription" ? subscriptionVariantOptions : productVariantOptions}
								/>
							)}
						</form.AppField>
					)}
				</form.Subscribe>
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

				<div className="flex items-center justify-end gap-1">
					{onCancel && (
						<Button type="button" variant="outline" size="xs" onClick={onCancel}>
							<XIcon className="size-3.5" />
							Batal
						</Button>
					)}
					<form.SubmitButton>
						{initialData && <FloppyDiskIcon className="size-3.5" />}
						{initialData ? "Simpan perubahan" : "Buat produk"}
					</form.SubmitButton>
				</div>
			</form.Form>
		</form.AppForm>
	);
}
