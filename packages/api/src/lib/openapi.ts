import { experimental_ArkTypeToJsonSchemaConverter as ArkTypeToJsonSchemaConverter } from "@orpc/arktype";

export const arkTypeToJsonSchemaConverter = new ArkTypeToJsonSchemaConverter({
	fallback: { morph: (ctx) => ctx.base },
});
