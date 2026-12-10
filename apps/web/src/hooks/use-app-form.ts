import { createFormHook } from "@tanstack/react-form";
import {
	CheckboxField,
	NumberField,
	SelectField,
	SubmitButton,
	SwitchField,
	TextareaField,
	TextField,
} from "@/components/admin/form-fields";
import { fieldContext, formContext } from "@/lib/form-context";

export const { useAppForm } = createFormHook({
	fieldContext,
	formContext,
	fieldComponents: { TextField, NumberField, TextareaField, CheckboxField, SwitchField, SelectField },
	formComponents: { SubmitButton },
});
