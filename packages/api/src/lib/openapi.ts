import type { AnySchema } from "@orpc/contract";
import { JSONSchemaFormat } from "@orpc/openapi";
import type { ConditionalSchemaConverter, JSONSchema } from "@orpc/openapi";
import type { ToJsonSchema } from "arktype";

type ArkTypeSchema = AnySchema & {
	toJsonSchema: (options?: ToJsonSchema.Options) => Exclude<JSONSchema, boolean>;
};

function isArkTypeSchema(schema: AnySchema | undefined): schema is ArkTypeSchema {
	return (
		schema !== undefined &&
		schema["~standard"].vendor === "arktype" &&
		"toJsonSchema" in schema &&
		typeof schema.toJsonSchema === "function"
	);
}

const toJsonSchemaOptions: ToJsonSchema.Options = {
	fallback: {
		date: (ctx) => ({
			...ctx.base,
			type: "string",
			format: JSONSchemaFormat.DateTime,
		}),
		morph: (ctx) => ctx.base,
		patternFlags: (ctx) => ({
			...ctx.base,
			pattern: ctx.pattern,
		}),
		default: (ctx) => ctx.base,
	},
};

export const arkTypeToJsonSchemaConverter: ConditionalSchemaConverter = {
	condition: isArkTypeSchema,
	convert(schema) {
		if (!isArkTypeSchema(schema)) return [true, {}];
		return [true, schema.toJsonSchema(toJsonSchemaOptions)];
	},
};
