import type { TryoutStatus } from "@bimbelbeta/contract/common/enums";

/** Adding or removing questions rescores finished attempts, and a draft has none. */
export function getRecalculationNote(status: TryoutStatus | undefined) {
	if (!status || status === "draft") return undefined;
	return "Tryout ini sudah terbit, jadi skor peserta yang sudah mengerjakan akan dihitung ulang.";
}
