import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { AdminRowActions, AdminRowDeleteItem } from "@/components/admin/admin-row-actions";
import { AdminChip, AdminMeta } from "@/components/admin/admin-status";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { AdminTablePagination } from "@/components/admin/admin-table-pagination";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatRupiah } from "@/lib/formatter";
import { variantConfig } from "@/lib/schemas";
import { useProductsList } from "../-hooks/use-products-list";
import { DeleteProductDialog } from "./delete-product-dialog";
import { RestoreProductDialog } from "./restore-product-dialog";

export function ProductsListPage() {
	const {
		data,
		isLoading,
		isPlaceholderData,
		isLoadingError,
		error,
		refetch,
		pageInfo,
		searchInput,
		variant,
		includeDeleted,
		deleteProductId,
		setDeleteProductId,
		restoreProductId,
		setRestoreProductId,
		handleSearch,
		handleVariantChange,
		handleIncludeDeletedChange,
		handleReset,
		handleNext,
		handlePrevious,
	} = useProductsList();

	const hasFilters = Boolean(searchInput || variant || includeDeleted);

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<Button size="xs" render={<Link to="/admin/products/create" />}>
						Tambah produk
					</Button>
				}
			>
				<Typography variant="title">Produk</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<SearchInput
					value={searchInput}
					onChange={handleSearch}
					placeholder="Cari nama produk..."
					onReset={hasFilters ? handleReset : undefined}
					filters={
						<FilterMenu
							fields={[
								{
									key: "variant",
									label: "Varian",
									value: variant ?? "all",
									onValueChange: handleVariantChange,
									options: Object.entries(variantConfig).map(([value, config]) => {
										const VariantIcon = config.icon;
										return {
											value,
											label: (
												<span className="text-muted-foreground inline-flex items-center gap-1.5">
													<VariantIcon className="size-3.5 shrink-0" />
													{config.label}
												</span>
											),
										};
									}),
								},
								{
									key: "includeDeleted",
									label: "Produk",
									value: includeDeleted ? "true" : "false",
									emptyValue: "false",
									onValueChange: handleIncludeDeletedChange,
									options: [{ value: "true", label: "Termasuk yang dihapus" }],
								},
							]}
						/>
					}
				/>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead className="w-11/20 lg:w-9/25">Nama</AdminTableHead>
							<AdminTableHead className="hidden w-4/25 lg:table-cell">Varian</AdminTableHead>
							<AdminTableHead className="w-3/10 text-right lg:w-7/50">Harga</AdminTableHead>
							<AdminTableHead className="hidden w-4/25 lg:table-cell">Tipe</AdminTableHead>
							<AdminTableHead className="hidden w-7/50 text-right lg:table-cell">Diperbarui</AdminTableHead>
							<AdminTableHead className="w-3/20 text-right lg:w-3/50">
								<span className="sr-only">Aksi</span>
							</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody
							isLoading={isLoading}
							isPlaceholderData={isPlaceholderData}
							isError={isLoadingError}
							error={error}
							onRetry={refetch}
							isEmpty={!isLoading && data?.items.length === 0}
							columns={6}
							emptyMessage={hasFilters ? "Tidak ada produk yang cocok dengan filter ini" : "Belum ada produk"}
							emptyAction={
								hasFilters ? (
									<Button variant="outline" size="xs" onClick={handleReset}>
										Hapus filter
									</Button>
								) : (
									<Button size="xs" render={<Link to="/admin/products/create" />}>
										Tambah produk
									</Button>
								)
							}
						>
							{data?.items.map((product) => {
								const variantInfo = variantConfig[product.variant] ?? variantConfig.credits;
								const VariantIcon = variantInfo.icon;
								const isDeleted = !!product.deletedAt;

								return (
									<AdminTableRow key={product.id} tone={isDeleted ? "muted" : "default"}>
										<AdminTableCell>
											<TableRowStack
												title={
													<Link
														to="/admin/products/$productId"
														params={{ productId: product.id }}
														className={tableRowLinkClass}
													>
														{product.name}
													</Link>
												}
												subtitle={
													<>
														<span className="truncate font-mono max-lg:hidden">{product.slug}</span>
														<span className="lg:hidden">
															{product.type === "subscription" ? "Langganan" : "Sekali beli"} · {variantInfo.label}
														</span>
													</>
												}
											/>
										</AdminTableCell>

										<AdminTableCell className="hidden lg:table-cell">
											<span className="text-muted-foreground inline-flex items-center gap-1.5">
												<VariantIcon className="size-3.5 shrink-0" />
												{variantInfo.label}
											</span>
										</AdminTableCell>

										<AdminTableCell className="text-right">
											<span className="whitespace-nowrap tabular-nums">{formatRupiah(product.price)}</span>
										</AdminTableCell>

										<AdminTableCell className="hidden lg:table-cell">
											{product.type === "subscription" ? (
												<AdminChip tone="accent">Langganan</AdminChip>
											) : (
												<AdminMeta>Sekali beli</AdminMeta>
											)}
										</AdminTableCell>

										<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap lg:table-cell">
											{product.updatedAt ? formatDateMedium(new Date(product.updatedAt)) : "—"}
										</AdminTableCell>

										<AdminTableCell className="relative z-10 text-right">
											<AdminRowActions label={`Aksi untuk ${product.name}`}>
												<DropdownMenuItem
													render={<Link to="/admin/products/$productId" params={{ productId: product.id }} />}
												>
													Buka produk
												</DropdownMenuItem>
												{isDeleted ? (
													<DropdownMenuItem onSelect={() => setRestoreProductId(product.id)}>
														<ArrowCounterClockwiseIcon className="size-4" /> Pulihkan produk
													</DropdownMenuItem>
												) : (
													<AdminRowDeleteItem onSelect={() => setDeleteProductId(product.id)}>
														Hapus produk
													</AdminRowDeleteItem>
												)}
											</AdminRowActions>
										</AdminTableCell>
									</AdminTableRow>
								);
							})}
						</AdminTableBody>
					</AdminTable>

					<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
				</AdminTableRoot>
			</AdminPageContent>

			<DeleteProductDialog
				productId={deleteProductId ?? ""}
				open={!!deleteProductId}
				onOpenChange={(open) => !open && setDeleteProductId(null)}
				onSuccess={() => {
					setDeleteProductId(null);
					void refetch();
				}}
			/>

			<RestoreProductDialog
				productId={restoreProductId ?? ""}
				open={!!restoreProductId}
				onOpenChange={(open) => !open && setRestoreProductId(null)}
				onSuccess={() => {
					setRestoreProductId(null);
					void refetch();
				}}
			/>
		</AdminPageRoot>
	);
}
