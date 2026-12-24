import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
	AdminBackLink,
	AdminFieldRow,
	AdminFormShell,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
} from "@/components/admin/admin-page";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { ProductForm } from "./product-form";
import { ProductFormHelpAccordion } from "./product-form-help-accordion";

export function ProductDetailPage() {
	const { productId } = useParams({ from: "/admin/_superadmin/products/$productId" });
	const navigate = useNavigate();
	const { data, isLoading, isLoadingError, error, refetch } = useQuery(
		orpc.admin.products.find.queryOptions({
			input: { productId },
		}),
	);
	const handleBack = () => navigate({ to: "/admin/products" });

	if (isLoading) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackLink to="/admin/products">Kembali ke produk</AdminBackLink>
					<Typography variant="title">Edit produk</Typography>
				</AdminPageHeader>
				<AdminPageContent className="max-w-none">
					<div className="xl:grid-cols-detail grid gap-4">
						<div className="min-w-0">
							<AdminFormShell>
								<div className="flex flex-col gap-4">
									{["Nama Produk", "Slug", "Deskripsi", "Harga (IDR)", "Tipe", "Varian"].map((label) => (
										<AdminFieldRow key={label} label={label}>
											<Skeleton className={label === "Deskripsi" ? "h-24 w-full" : "h-9 w-full"} />
										</AdminFieldRow>
									))}
								</div>
							</AdminFormShell>
						</div>
						<aside className="flex min-w-0 flex-col gap-4">
							<ProductFormHelpAccordion />
						</aside>
					</div>
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (isLoadingError) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackLink to="/admin/products">Kembali ke produk</AdminBackLink>
				</AdminPageHeader>
				<AdminPageContent>
					<ErrorState title="Produk gagal dimuat" error={error} onRetry={refetch} />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (!data?.product) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<Typography variant="title">Produk tidak ditemukan</Typography>
				</AdminPageHeader>
			</AdminPageRoot>
		);
	}

	const { product } = data;

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminBackLink to="/admin/products">Kembali ke produk</AdminBackLink>
				<Typography variant="title">Edit produk</Typography>
			</AdminPageHeader>

			<AdminPageContent className="max-w-none">
				<div className="xl:grid-cols-detail grid gap-4">
					<div className="min-w-0">
						<AdminFormShell>
							<ProductForm
								initialData={{
									id: product.id,
									name: product.name,
									slug: product.slug,
									description: product.description,
									price: product.price,
									type: product.type,
									variant: product.variant,
									fixedExpiryMonth: product.fixedExpiryMonth,
									fixedExpiryDay: product.fixedExpiryDay,
									durationDays: product.durationDays,
									credits: product.credits,
								}}
								onSuccess={() => navigate({ to: "/admin/products", ignoreBlocker: true })}
								onCancel={handleBack}
							/>
						</AdminFormShell>
					</div>
					<aside className="flex min-w-0 flex-col gap-4">
						<ProductFormHelpAccordion />
					</aside>
				</div>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
