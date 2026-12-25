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

export function CreateProductPage() {
	const navigate = useNavigate();

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminBackLink to="/admin/products">Kembali ke produk</AdminBackLink>
				<Typography variant="title">Buat produk</Typography>
			</AdminPageHeader>

			<AdminPageContent className="max-w-none">
				<AdminFormShell>
					<ProductForm
						onSuccess={(productId) => {
							void navigate({ to: "/admin/products/$productId", params: { productId }, ignoreBlocker: true });
						}}
					/>
				</AdminFormShell>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
