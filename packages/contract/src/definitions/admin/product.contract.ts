import { product } from "@bimbelbeta/db/schema/transaction";
import { type } from "arktype";
import { createSelectSchema } from "drizzle-orm/arktype";
import { ProductTypeSchema, ProductVariantSchema } from "@/common/enums";
import { PageInfoSchema, PaginationInputSchema } from "@/common/pagination";
import { MessageResponseSchema } from "@/common/response";
import { oc } from "@/lib/contract-definition";

const ProductSchema = createSelectSchema(product);

const ProductListInputSchema = type({
	"...": PaginationInputSchema,
	search: "string?",
	"variant?": ProductVariantSchema,
	includeDeleted: "boolean?",
});

const ProductListOutputSchema = type({
	items: ProductSchema.array(),
	pageInfo: PageInfoSchema,
});

const ProductDetailOutputSchema = type({
	product: ProductSchema,
});

const ProductCreateOutputSchema = type({
	message: "string",
	id: "string",
});

const PositivePriceSchema = type(/^\d+(\.\d{1,2})?$/).narrow((value) => Number(value) > 0);

const ProductCreateInputSchema = type({
	name: "string",
	slug: "string | null?",
	description: "string | null?",
	price: PositivePriceSchema,
	type: ProductTypeSchema,
	variant: ProductVariantSchema,
	fixedExpiryMonth: "number.integer | null?",
	fixedExpiryDay: "number.integer | null?",
	durationDays: "number.integer | null?",
	credits: "number.integer | null?",
});

const ProductUpdateInputSchema = type({
	"...": ProductCreateInputSchema.partial(),
	productId: "string",
});

export const adminProductContract = {
	list: oc
		.route({
			path: "/admin/products",
			method: "GET",
			tags: ["Admin - Products"],
		})
		.input(ProductListInputSchema)
		.output(ProductListOutputSchema),
	find: oc
		.route({
			path: "/admin/products/{productId}",
			method: "GET",
			tags: ["Admin - Products"],
		})
		.input(type({ productId: "string" }))
		.output(ProductDetailOutputSchema),
	create: oc
		.route({
			path: "/admin/products",
			method: "POST",
			tags: ["Admin - Products"],
		})
		.input(ProductCreateInputSchema)
		.output(ProductCreateOutputSchema),
	update: oc
		.route({
			path: "/admin/products/{productId}",
			method: "PATCH",
			tags: ["Admin - Products"],
		})
		.input(ProductUpdateInputSchema)
		.output(MessageResponseSchema),
	remove: oc
		.route({
			path: "/admin/products/{productId}",
			method: "DELETE",
			tags: ["Admin - Products"],
		})
		.input(type({ productId: "string" }))
		.output(MessageResponseSchema),
	restore: oc
		.route({
			path: "/admin/products/{productId}/restore",
			method: "POST",
			tags: ["Admin - Products"],
		})
		.input(type({ productId: "string" }))
		.output(MessageResponseSchema),
};
