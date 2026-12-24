import { useNavigate } from "@tanstack/react-router";
import {
	AdminBackLink,
	AdminFormShell,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
} from "@/components/admin/admin-page";
import { Typography } from "@/components/ui/typography";
import { ProductForm } from "./product-form";
import { ProductFormHelpAccordion } from "./product-form-help-accordion";

export function CreateProductPage() {
	const navigate = useNavigate();

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminBackLink to="/admin/products">Kembali ke produk</AdminBackLink>
				<Typography variant="title">Buat produk</Typography>
			</AdminPageHeader>

			<AdminPageContent className="max-w-none">
				<div className="xl:grid-cols-detail grid gap-4">
					<div className="min-w-0">
						<AdminFormShell>
							<ProductForm
								onSuccess={(productId) => {
									void navigate({ to: "/admin/products/$productId", params: { productId }, ignoreBlocker: true });
								}}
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
