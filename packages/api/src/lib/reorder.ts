import type { DbClient } from "@bimbelbeta/db";
import { and, inArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { DomainError } from "@/lib/domain-error";

export function assertReorderIdsMatch(existingIds: number[], incomingIds: number[], message: string): void {
	const incomingSet = new Set(incomingIds);
	if (
		incomingSet.size !== incomingIds.length ||
		existingIds.length !== incomingIds.length ||
		existingIds.some((existingId) => !incomingSet.has(existingId))
	) {
		throw new DomainError("BAD_REQUEST", message);
	}
}

export function assertReorderItemsMatch(
	existingIds: number[],
	items: { id: number; order: number }[],
	message: string,
): void {
	assertReorderIdsMatch(
		existingIds,
		items.map((item) => item.id),
		message,
	);
	if (new Set(items.map((item) => item.order)).size !== items.length) {
		throw new DomainError("BAD_REQUEST", "Daftar urutan mengandung posisi duplikat");
	}
}

export async function reorderRows(
	client: DbClient,
	options: {
		table: PgTable;
		idColumn: PgColumn;
		orderColumn: PgColumn;
		where: SQL | undefined;
		items: { id: number; order: number }[];
		touchUpdatedAt?: boolean;
	},
): Promise<void> {
	const { table, idColumn, orderColumn, where, items, touchUpdatedAt } = options;
	if (items.length === 0) {
		throw new DomainError("BAD_REQUEST", "Daftar urutan tidak boleh kosong");
	}

	const ids = items.map((item) => item.id);
	if (new Set(ids).size !== ids.length) {
		throw new DomainError("BAD_REQUEST", "Daftar urutan mengandung ID duplikat");
	}
	if (new Set(items.map((item) => item.order)).size !== items.length) {
		throw new DomainError("BAD_REQUEST", "Daftar urutan mengandung posisi duplikat");
	}

	const scopedWhere = and(where, inArray(idColumn, ids));
	const caseExpr = sql.join(
		items.map((item) => sql`WHEN ${idColumn} = ${item.id} THEN ${item.order}::int`),
		sql` `,
	);
	const timestamp = touchUpdatedAt ? { updatedAt: new Date() } : {};

	await client.transaction(async (tx) => {
		await tx
			.update(table)
			.set({ order: sql`-${idColumn}`, ...timestamp })
			.where(scopedWhere);
		await tx
			.update(table)
			.set({ order: sql`CASE ${caseExpr} ELSE ${orderColumn} END`, ...timestamp })
			.where(scopedWhere);
	});
}
