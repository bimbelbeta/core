import { type } from "arktype";
import { QuestionOrderSchema } from "@/common/enums";
import { SubtestSchema } from "@/common/tryout";
import { oc } from "@/lib/contract-definition";

const SubtestFieldsSchema = type({
	name: "string",
	description: "string?",
	duration: "number?",
	"questionOrder?": QuestionOrderSchema,
});

export const adminSubtestContract = {
	find: oc
		.route({ path: "/admin/tryouts/subtests/{id}", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number" }))
		.output(SubtestSchema),
	create: oc
		.route({ path: "/admin/tryouts/{tryoutId}/subtests", method: "POST", tags: ["Admin - Tryouts"] })
		.input(
			type({
				"...": SubtestFieldsSchema,
				tryoutId: "number",
			}),
		)
		.output(type({ message: "string", id: "number" })),
	update: oc
		.route({ path: "/admin/tryouts/subtests/{id}", method: "PATCH", tags: ["Admin - Tryouts"] })
		.input(
			type({
				"...": SubtestFieldsSchema.partial(),
				id: "number",
				scoringMap: type("Record<string, number>").or("null").optional(),
			}),
		)
		.output(type({ message: "string" })),
	reorder: oc
		.route({ path: "/admin/tryouts/{tryoutId}/subtests/order", method: "PUT", tags: ["Admin - Tryouts"] })
		.input(type({ tryoutId: "number", subtestIds: "number[]" }))
		.output(type({ message: "string" })),
	remove: oc
		.route({ path: "/admin/tryouts/subtests/{id}", method: "DELETE", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number" }))
		.output(type({ message: "string" })),
};
