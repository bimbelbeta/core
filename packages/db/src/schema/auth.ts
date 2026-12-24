import { defineRelationsPart } from "drizzle-orm";
import { boolean, index, integer, text, timestamp } from "drizzle-orm/pg-core";
import { app } from "@/schema/app";
import { USER_ROLES } from "@/schema/enum-values";

export const userRole = app.enum("user_role", USER_ROLES);

export const user = app.table("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	username: text("username").unique(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified").default(false).notNull(),
	image: text("image"),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => /* @__PURE__ */ new Date())
		.notNull(),
	role: userRole("role").default("user").notNull(),
	premiumExpiresAt: timestamp("premium_expires_at"),
	tryoutCredits: integer("tryout_credits").default(0).notNull(),
	targetUniversityId: integer("target_university_id"),
	targetStudyProgramId: integer("target_study_program_id"),
});

export const session = app.table(
	"session",
	{
		id: text("id").primaryKey(),
		expiresAt: timestamp("expires_at").notNull(),
		token: text("token").notNull().unique(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull(),
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
	},
	(table) => [index("session_userId_idx").on(table.userId)],
);

export const account = app.table(
	"account",
	{
		id: text("id").primaryKey(),
		accountId: text("account_id").notNull(),
		providerId: text("provider_id").notNull(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		accessToken: text("access_token"),
		refreshToken: text("refresh_token"),
		idToken: text("id_token"),
		accessTokenExpiresAt: timestamp("access_token_expires_at"),
		refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
		scope: text("scope"),
		password: text("password"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull(),
	},
	(table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = app.table(
	"verification",
	{
		id: text("id").primaryKey(),
		identifier: text("identifier").notNull(),
		value: text("value").notNull(),
		expiresAt: timestamp("expires_at").notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull(),
	},
	(table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const authRelations = defineRelationsPart({ user, session, account }, (relations) => ({
	user: {
		sessions: relations.many.session({
			from: relations.user.id,
			to: relations.session.userId,
		}),
		accounts: relations.many.account({
			from: relations.user.id,
			to: relations.account.userId,
		}),
	},
	session: {
		user: relations.one.user({
			from: relations.session.userId,
			to: relations.user.id,
		}),
	},
	account: {
		user: relations.one.user({
			from: relations.account.userId,
			to: relations.user.id,
		}),
	},
}));
