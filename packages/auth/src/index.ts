import { db } from "@bimbelbeta/db";
import * as schema from "@bimbelbeta/db/schema/auth";
import { userRole } from "@bimbelbeta/db/schema/auth";
import { type } from "arktype";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { username } from "better-auth/plugins";
import { Resend } from "resend";
import { generateResetPasswordEmail } from "@/lib/templates/reset-password";

export const resend = new Resend(process.env.RESEND_API_KEY);

const isUsername = (value: string) => value.length >= 3 && value.length <= 30 && /^[a-zA-Z0-9 ]+$/.test(value);

export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "pg",
		schema,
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
		...(process.env.TRUSTED_ORIGINS ? process.env.TRUSTED_ORIGINS.split(",").map((o) => o.trim()) : []),
	],
	emailAndPassword: {
		enabled: true,
		sendResetPassword: async ({ user, url, token }) => {
			await resend.emails.send({
				from: "bimbelbeta <noreply@bimbelbeta.com>",
				to: user.email,
				subject: "Pesan Otomatis: Permintaan Pengaturan Ulang Kata Sandi",
				html: generateResetPasswordEmail(user.name, url, token),
			});
		},
	},
	plugins: [
		username({
			usernameValidator: (value) => isUsername(value.trim()),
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
					if (typeof newUser.username === "string" || !context) return;
					const displayUsername = newUser.name.trim();
					if (!isUsername(displayUsername)) return;
					const username = displayUsername.toLowerCase();
					const taken = await context.context.adapter.findOne({
						model: "user",
						where: [{ field: "username", value: username }],
					});
					if (taken) return;
					return { data: { ...newUser, username, displayUsername } };
				},
			},
		},
	},
	session: {
		expiresIn: 60 * 60 * 24 * 14,
		updateAge: 60 * 60 * 24,
		cookieCache: {
			enabled: false,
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
