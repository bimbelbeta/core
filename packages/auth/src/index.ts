import { db } from "@bimbelbeta/db";
import { account, session, user, userRole, verification } from "@bimbelbeta/db/schema/auth";
import { type } from "arktype";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { username } from "better-auth/plugins";
import { Resend } from "resend";
import { generateResetPasswordEmail } from "@/lib/templates/reset-password";

export const resend = new Resend(process.env.RESEND_API_KEY);

const usernameFormat = type(/^[a-zA-Z0-9 ]{3,30}$/);
const displayNameFormat = type(/^[^<>\p{Cc}]*$/u).and("string <= 100");

function assertDisplayName(name: string | undefined) {
	if (name === undefined || displayNameFormat.allows(name)) return;
	throw new APIError("BAD_REQUEST", { message: "Nama maksimal 100 karakter dan tidak boleh mengandung < atau >." });
}

const imageFormat = type("string <= 2048");

function assertImage(image: string | null | undefined) {
	if (!image) return;
	if (!imageFormat.allows(image)) {
		throw new APIError("BAD_REQUEST", { message: "Tautan foto profil maksimal 2048 karakter." });
	}
	let parsedUrl: URL;
	try {
		parsedUrl = new URL(image);
	} catch {
		throw new APIError("BAD_REQUEST", { message: "Tautan foto profil harus berupa URL http atau https yang valid." });
	}
	if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
		throw new APIError("BAD_REQUEST", { message: "Tautan foto profil harus menggunakan protokol http atau https." });
	}
}

export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: { user, session, account, verification },
	}),
	user: {
		additionalFields: {
			role: {
				type: [...userRole.enumValues],
				required: true,
				defaultValue: "user",
				input: false,
			},
			premiumExpiresAt: {
				type: "date",
				validator: {
					input: type("Date"),
				},
				required: false,
				defaultValue: null,
				input: false,
			},
			tryoutCredits: {
				type: "number",
				required: true,
				validator: {
					input: type("number"),
				},
				defaultValue: 0,
				input: false,
			},
			targetUniversityId: {
				type: "number",
				required: false,
				defaultValue: null,
				input: false,
			},
			targetStudyProgramId: {
				type: "number",
				required: false,
				defaultValue: null,
				input: false,
			},
		},
	},
	trustedOrigins: [
		process.env.CORS_ORIGIN || "http://localhost:3000",
		...(process.env.TRUSTED_ORIGINS
			? process.env.TRUSTED_ORIGINS.split(",")
					.map((origin) => origin.trim())
					.filter(Boolean)
			: []),
	],
	emailAndPassword: {
		enabled: true,
		sendResetPassword: async ({ user, url, token }) => {
			const { error } = await resend.emails.send({
				from: "bimbelbeta <noreply@bimbelbeta.com>",
				to: user.email,
				subject: "Pesan Otomatis: Permintaan Pengaturan Ulang Kata Sandi",
				html: generateResetPasswordEmail(user.name, url, token),
			});
			if (error) {
				throw new APIError("INTERNAL_SERVER_ERROR", {
					message: "Gagal mengirim email pengaturan ulang kata sandi. Coba lagi nanti.",
				});
			}
		},
	},
	plugins: [
		username({
			displayUsername: false,
			usernameValidator: (value) => usernameFormat.allows(value.trim()),
		}),
	],
	socialProviders: {
		google: {
			clientId: process.env.GOOGLE_CLIENT_ID ?? "",
			clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
			accessType: "offline",
			prompt: "select_account consent",
		},
	},
	databaseHooks: {
		user: {
			create: {
				before: async (newUser, context) => {
					assertDisplayName(newUser.name);
					assertImage(newUser.image);
					if (typeof newUser.username === "string" || context?.path !== "/sign-up/email") return;
					const name = newUser.name.trim();
					if (!usernameFormat.allows(name)) return;
					const username = name.toLowerCase();
					const taken = await context.context.adapter.findOne({
						model: "user",
						where: [{ field: "username", value: username }],
					});
					if (taken) return;
					return { data: { ...newUser, username } };
				},
			},
			update: {
				before: async (changes) => {
					assertDisplayName(changes.name);
					assertImage(changes.image);
				},
			},
		},
	},
	session: {
		expiresIn: 60 * 60 * 24 * 14,
		updateAge: 60 * 60 * 24,
		cookieCache: {
			enabled: true,
			maxAge: 60 * 5,
		},
	},
	secret: process.env.BETTER_AUTH_SECRET,
	baseURL: process.env.BETTER_AUTH_URL,
	advanced: {
		defaultCookieAttributes: {
			sameSite: "Lax",
			secure: process.env.NODE_ENV === "production",
			httpOnly: true,
		},
		ipAddress: {
			trustedProxies: ["127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "::1/128", "fc00::/7"],
		},
		...(process.env.NODE_ENV === "production" && {
			crossSubDomainCookies: {
				enabled: true,
				domain: ".bimbelbeta.com",
			},
		}),
	},
});
