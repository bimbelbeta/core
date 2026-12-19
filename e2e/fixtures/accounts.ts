import path from "node:path";

export const E2E_DIR = path.resolve(import.meta.dirname, "..");

export const E2E_WEB_URL = process.env.E2E_WEB_URL ?? "http://localhost:3000";
export const E2E_SERVER_URL = process.env.E2E_SERVER_URL ?? "http://localhost:3001";

export const E2E_ACCOUNTS = {
	student: {
		email: "student-uat@bimbelbeta.local",
		password: "Password123!",
	},
	superadmin: {
		email: "superadmin-uat@bimbelbeta.local",
		password: "Password123!",
	},
} as const;

export const STORAGE_STATE_PATHS = {
	student: path.join(E2E_DIR, ".auth", "student.json"),
	superadmin: path.join(E2E_DIR, ".auth", "superadmin.json"),
} as const;
