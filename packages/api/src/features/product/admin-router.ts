import { superAdminImplementer } from "@/lib/router-definition";
import { productService } from "./service";

const superadmin = superAdminImplementer;

const list = superadmin.admin.products.list.handler(async ({ input }) => productService.getProductsForAdmin(input));

const find = superadmin.admin.products.find.handler(async ({ input }) => productService.getProduct(input.productId));

const create = superadmin.admin.products.create.handler(async ({ input }) => productService.createProduct(input));

const update = superadmin.admin.products.update.handler(async ({ input }) => productService.updateProduct(input));

const remove = superadmin.admin.products.remove.handler(async ({ input }) =>
	productService.removeProduct(input.productId),
);

const restore = superadmin.admin.products.restore.handler(async ({ input }) =>
	productService.restoreProduct(input.productId),
);

export const adminProductRouter = {
	list,
	find,
	create,
	update,
	remove,
	restore,
};
