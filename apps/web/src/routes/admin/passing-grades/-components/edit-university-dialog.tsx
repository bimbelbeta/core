import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { useState } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";
import { universityDetailsFieldMap, UniversityDetailsFields, universityDetailsSchema } from "./university-fields";

const universitySchema = type({
	"...": universityDetailsSchema,
	name: type(/\S/).configure({ message: "Isi nama universitas" }),
	isActive: "boolean",
});

export function EditUniversityDialog({ universityId }: { universityId: number }) {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger render={<Button size="xs" variant="outline" />}>Edit universitas</DialogTrigger>
			<DialogContent size="lg" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>Edit universitas</DialogTitle>
				</DialogHeader>
				<EditUniversityForm universityId={universityId} onSuccess={() => setIsOpen(false)} />
			</DialogContent>
		</Dialog>
	);
}

function EditUniversityForm({ universityId, onSuccess }: { universityId: number; onSuccess: () => void }) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();
	const { data: university } = useQuery(
		orpc.admin.university.universities.find.queryOptions({ input: { id: universityId } }),
	);

	const updateUniversity = useMutation(
		orpc.admin.university.universities.update.mutationOptions({
			onSuccess: async () => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				await showDone("Universitas diperbarui");
				onSuccess();
			},
		}),
	);

	const defaultValues: typeof universitySchema.infer = {
		name: university?.name ?? "",
		logo: university?.logo ?? "",
		description: university?.description ?? "",
		location: university?.location ?? "",
		website: university?.website ?? "",
		rank: university?.rank ?? null,
		isActive: university?.isActive ?? true,
	};

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			await updateUniversity.mutateAsync({
				id: universityId,
				name: value.name.trim(),
				logo: value.logo || null,
				description: value.description || null,
				location: value.location || null,
				website: value.website || null,
				rank: value.rank,
				isActive: value.isActive,
			});
		},
		validators: {
			onChange: universitySchema,
		},
	});

	return (
		<form.AppForm>
			<form.Form className={modalFormSurface}>
				<DialogBody>
					<form.AppField name="name">{(field) => <field.TextField label="Nama" />}</form.AppField>
					<UniversityDetailsFields form={form} fields={universityDetailsFieldMap} />
					<form.AppField name="isActive">{(field) => <field.SwitchField label="Status aktif" />}</form.AppField>
				</DialogBody>

				<DialogFooter>
					<ActionError error={updateUniversity.error} />
					<form.SubmitButton isDone={isDone}>Simpan perubahan</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
