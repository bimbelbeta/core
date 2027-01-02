import { randomInt } from "node:crypto";

export function generateReferralCode(): string {
	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	const randomPart = Array.from({ length: 6 }, () => chars[randomInt(0, chars.length)]).join("");
	return `PREM${randomPart}`;
}
