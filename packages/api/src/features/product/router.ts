import { authedImplementer } from "@/lib/router-definition";
import { productService } from "./service";

const authed = authedImplementer;

const list = authed.product.list.handler(async ({ input }) => productService.getProductsForMember(input));

export const productRouter = {
	list,
};
