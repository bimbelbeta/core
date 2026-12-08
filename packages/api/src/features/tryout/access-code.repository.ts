import type { DbClient } from "@bimbelbeta/db";
import { tryoutAccessCode } from "@bimbelbeta/db/schema/tryout";
import { and, desc, eq } from "drizzle-orm";
import type { AccessCodeInsert, AccessCodeRow } from "./repository";

export type AccessCodeSummary = Pick<AccessCodeRow, "id" | "isActive" | "expiresAt" | "maxUses" | "usedCount">;

export type AccessCodeView = Pick<
	AccessCodeRow,
	"id" | "codePreview" | "label" | "isActive" | "expiresAt" | "maxUses" | "usedCount" | "createdAt" | "updatedAt"
>;

export function createAccessCodeRepository(client: DbClient) {
	async function findAccessCode(tryoutId: number, codeHash: string): Promise<AccessCodeSummary | undefined> {
		const [row] = await client
			.select({
				id: tryoutAccessCode.id,
				isActive: tryoutAccessCode.isActive,
				expiresAt: tryoutAccessCode.expiresAt,
				maxUses: tryoutAccessCode.maxUses,
				usedCount: tryoutAccessCode.usedCount,
			})
			.from(tryoutAccessCode)
			.where(and(eq(tryoutAccessCode.tryoutId, tryoutId), eq(tryoutAccessCode.codeHash, codeHash)))
			.limit(1);
		return row;
	}

	async function listAccessCodes(tryoutId: number): Promise<AccessCodeView[]> {
		return client
			.select({
				id: tryoutAccessCode.id,
				codePreview: tryoutAccessCode.codePreview,
				label: tryoutAccessCode.label,
				isActive: tryoutAccessCode.isActive,
				expiresAt: tryoutAccessCode.expiresAt,
				maxUses: tryoutAccessCode.maxUses,
				usedCount: tryoutAccessCode.usedCount,
				createdAt: tryoutAccessCode.createdAt,
				updatedAt: tryoutAccessCode.updatedAt,
			})
			.from(tryoutAccessCode)
			.where(eq(tryoutAccessCode.tryoutId, tryoutId))
			.orderBy(desc(tryoutAccessCode.createdAt));
	}

	async function insertAccessCode(values: AccessCodeInsert): Promise<AccessCodeView | undefined> {
		const [row] = await client.insert(tryoutAccessCode).values(values).returning({
			id: tryoutAccessCode.id,
			codePreview: tryoutAccessCode.codePreview,
			label: tryoutAccessCode.label,
			isActive: tryoutAccessCode.isActive,
			expiresAt: tryoutAccessCode.expiresAt,
			maxUses: tryoutAccessCode.maxUses,
			usedCount: tryoutAccessCode.usedCount,
			createdAt: tryoutAccessCode.createdAt,
			updatedAt: tryoutAccessCode.updatedAt,
		});
		return row;
	}

	async function updateAccessCodeStatus(
		tryoutId: number,
		accessCodeId: number,
		isActive: boolean,
	): Promise<Pick<AccessCodeRow, "id" | "isActive"> | undefined> {
		const [row] = await client
			.update(tryoutAccessCode)
			.set({ isActive, updatedAt: new Date() })
			.where(and(eq(tryoutAccessCode.id, accessCodeId), eq(tryoutAccessCode.tryoutId, tryoutId)))
			.returning({ id: tryoutAccessCode.id, isActive: tryoutAccessCode.isActive });
		return row;
	}

	return {
		findAccessCode,
		listAccessCodes,
		insertAccessCode,
		updateAccessCodeStatus,
	};
}

export type AccessCodeRepository = ReturnType<typeof createAccessCodeRepository>;
