import { generateSlug } from "@bimbelbeta/contract/utils";
import { db } from "@bimbelbeta/db";
import { DomainError } from "@/lib/domain-error";
import { buildStringIdCursorPage, decodeStringIdPage } from "@/lib/pagination/cursor";
import { createProductRepository } from "./repository";
import type { ProductChanges, ProductRepository, ProductRow } from "./repository";

export type MemberListInput = { limit?: number; after?: string; before?: string };

export type AdminListInput = {
	limit?: number;
	after?: string;
	before?: string;
	search?: string;
	variant?: ProductRow["variant"];
	includeDeleted?: boolean;
};

export type CreateProductInput = {
	name: string;
	slug?: string | null;
	description?: string | null;
	price: string;
	type: ProductRow["type"];
	variant: ProductRow["variant"];
	fixedExpiryMonth?: number | null;
	fixedExpiryDay?: number | null;
	durationDays?: number | null;
	credits?: number | null;
};

export type UpdateProductInput = {
	productId: string;
	name?: string;
	slug?: string | null;
	description?: string | null;
	price?: string;
	type?: ProductRow["type"];
	variant?: ProductRow["variant"];
	fixedExpiryMonth?: number | null;
	fixedExpiryDay?: number | null;
	durationDays?: number | null;
	credits?: number | null;
};

function productNotFound() {
	return new DomainError("NOT_FOUND", "Product tidak ditemukan");
}

export function createProductService({ productRepository }: { productRepository: ProductRepository }) {
	return {
		async getProductsForMember(input: MemberListInput | undefined) {
			const { limit, backward, cursorId, hasCursor } = decodeStringIdPage(input);
			const rows = await productRepository.getProductsForMember({
				limit,
				cursorId: cursorId ?? null,
				backward,
			});
			return buildStringIdCursorPage(rows, limit, backward, hasCursor);
		},

		async getProductsForAdmin(input: AdminListInput) {
			const { limit, backward, cursorId, hasCursor } = decodeStringIdPage(input, 10);
			const rows = await productRepository.getProductsForAdmin({
				limit,
				cursorId: cursorId ?? null,
				backward,
				search: input.search,
				variant: input.variant,
				includeDeleted: !!input.includeDeleted,
			});
			return buildStringIdCursorPage(rows, limit, backward, hasCursor);
		},

		async getProduct(productId: string) {
			const found = await productRepository.getProductById(productId);
			if (!found) throw productNotFound();
			return { product: found };
		},

		async createProduct(input: CreateProductInput) {
			if (input.variant === "fixed_date") {
				if (!input.fixedExpiryMonth || !input.fixedExpiryDay) {
					throw new DomainError(
						"BAD_REQUEST",
						"fixedExpiryMonth dan fixedExpiryDay wajib diisi untuk variant fixed_date",
					);
				}
				if (input.fixedExpiryMonth < 1 || input.fixedExpiryMonth > 12) {
					throw new DomainError("BAD_REQUEST", "fixedExpiryMonth harus antara 1 dan 12");
				}
				if (input.fixedExpiryDay < 1 || input.fixedExpiryDay > 31) {
					throw new DomainError("BAD_REQUEST", "fixedExpiryDay harus antara 1 dan 31");
				}
			}

			if (input.variant === "monthly") {
				if (!input.durationDays || input.durationDays < 1) {
					throw new DomainError("BAD_REQUEST", "durationDays wajib diisi untuk variant monthly");
				}
			}

			if (input.variant === "credits") {
				if (!input.credits || input.credits < 1) {
					throw new DomainError("BAD_REQUEST", "credits wajib diisi untuk variant credits");
				}
			}

			const slug = input.slug?.trim() || generateSlug(input.name);

			const existingSlug = await productRepository.getProductBySlug(slug);
			if (existingSlug) {
				throw new DomainError("BAD_REQUEST", `Slug "${slug}" sudah digunakan`);
			}

			const created = await productRepository.createProduct({
				name: input.name,
				slug,
				description: input.description ?? null,
				price: input.price,
				type: input.type,
				variant: input.variant,
				fixedExpiryMonth: input.variant === "fixed_date" ? input.fixedExpiryMonth : null,
				fixedExpiryDay: input.variant === "fixed_date" ? input.fixedExpiryDay : null,
				durationDays: input.variant === "monthly" ? input.durationDays : null,
				credits: input.variant === "credits" ? input.credits : null,
			});

			if (!created) {
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat product");
			}

			return {
				message: "Product berhasil dibuat",
				id: created.id,
			};
		},

		async updateProduct(input: UpdateProductInput) {
			const existing = await productRepository.getProductById(input.productId);

			if (!existing) {
				throw productNotFound();
			}

			if (existing.deletedAt) {
				throw new DomainError(
					"BAD_REQUEST",
					"Tidak dapat mengupdate product yang sudah dihapus. Gunakan restore terlebih dahulu.",
				);
			}

			const effectiveVariant = input.variant ?? existing.variant;

			if (effectiveVariant === "fixed_date") {
				const month = input.fixedExpiryMonth ?? existing.fixedExpiryMonth;
				const day = input.fixedExpiryDay ?? existing.fixedExpiryDay;
				if (!month || !day) {
					throw new DomainError(
						"BAD_REQUEST",
						"fixedExpiryMonth dan fixedExpiryDay wajib diisi untuk variant fixed_date",
					);
				}
				if (month < 1 || month > 12) {
					throw new DomainError("BAD_REQUEST", "fixedExpiryMonth harus antara 1-12");
				}
				if (day < 1 || day > 31) {
					throw new DomainError("BAD_REQUEST", "fixedExpiryDay harus antara 1-31");
				}
			}

			if (effectiveVariant === "monthly") {
				const duration = input.durationDays ?? existing.durationDays;
				if (!duration || duration < 1) {
					throw new DomainError("BAD_REQUEST", "durationDays wajib diisi untuk variant monthly");
				}
			}

			if (effectiveVariant === "credits") {
				const credits = input.credits ?? existing.credits;
				if (!credits || credits < 1) {
					throw new DomainError("BAD_REQUEST", "credits wajib diisi untuk variant credits");
				}
			}

			const nextSlug = input.slug === null ? undefined : input.slug;

			if (nextSlug && nextSlug !== existing.slug) {
				const slugConflict = await productRepository.getProductBySlug(nextSlug);
				if (slugConflict) {
					throw new DomainError("BAD_REQUEST", `Slug "${nextSlug}" sudah digunakan`);
				}
			}

			const updateData: ProductChanges = {
				updatedAt: new Date(),
			};

			if (input.name !== undefined) updateData.name = input.name;
			if (nextSlug !== undefined) updateData.slug = nextSlug;
			if (input.description !== undefined) updateData.description = input.description ?? null;
			if (input.price !== undefined) updateData.price = input.price;
			if (input.type !== undefined) updateData.type = input.type;
			updateData.variant = effectiveVariant;
			updateData.fixedExpiryMonth =
				effectiveVariant === "fixed_date" ? (input.fixedExpiryMonth ?? existing.fixedExpiryMonth) : null;
			updateData.fixedExpiryDay =
				effectiveVariant === "fixed_date" ? (input.fixedExpiryDay ?? existing.fixedExpiryDay) : null;
			updateData.durationDays = effectiveVariant === "monthly" ? (input.durationDays ?? existing.durationDays) : null;
			updateData.credits = effectiveVariant === "credits" ? (input.credits ?? existing.credits) : null;

			const updated = await productRepository.updateProduct(input.productId, updateData);

			if (!updated) {
				throw productNotFound();
			}

			return { message: "Product berhasil diperbarui" };
		},

		async removeProduct(productId: string) {
			const existing = await productRepository.getProductById(productId);

			if (!existing) {
				throw productNotFound();
			}

			if (existing.deletedAt) {
				throw new DomainError("BAD_REQUEST", "Product sudah dihapus");
			}

			const deleted = await productRepository.softDeleteProduct(productId);

			if (!deleted) {
				throw productNotFound();
			}

			return { message: "Product berhasil dihapus" };
		},

		async restoreProduct(productId: string) {
			const existing = await productRepository.getDeletedProductById(productId);

			if (!existing) {
				throw new DomainError("NOT_FOUND", "Product tidak ditemukan atau belum dihapus");
			}

			const restored = await productRepository.restoreProduct(productId);

			if (!restored) {
				throw productNotFound();
			}

			return { message: "Product berhasil dipulihkan" };
		},
	};
}

export const productService = createProductService({
	productRepository: createProductRepository(db),
});
