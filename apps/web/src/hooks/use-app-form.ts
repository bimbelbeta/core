import "@/lib/arktype-config";
import { createFormHook } from "@tanstack/react-form";
import {
	CheckboxField,
	Form,
	NumberField,
	SelectField,
	SubmitButton,
	SwitchField,
	TextareaField,
	TextField,
} from "@/components/admin/form-fields";
import { fieldContext, formContext } from "@/lib/form-context";

export const { useAppForm, withFieldGroup } = createFormHook({
	fieldContext,
	formContext,
	fieldComponents: { TextField, NumberField, TextareaField, CheckboxField, SwitchField, SelectField },
	formComponents: { Form, SubmitButton },
});
