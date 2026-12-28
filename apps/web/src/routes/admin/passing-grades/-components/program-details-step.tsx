import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";
import {
	NO_ACCREDITATION,
	programDetailsDefaults,
	programDetailsFieldMap,
	ProgramDetailsFields,
	programDetailsSchema,
} from "./program-fields";

interface ProgramDetailsStepProps {
	universityId: number;
	programId: number;
	onSuccess: () => void;
	onBack: () => void;
	summary?: ReactNode;
}

export function ProgramDetailsStep({ universityId, programId, onSuccess, onBack, summary }: ProgramDetailsStepProps) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();
	const linkProgram = useMutation(
		orpc.admin.university.universityPrograms.create.mutationOptions({
			onSuccess: async () => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				await showDone("Program studi ditambahkan");
				onSuccess();
			},
		}),
	);

	const form = useAppForm({
		defaultValues: programDetailsDefaults,
		onSubmit: async ({ value }) => {
			if (value.averageScore === null) return;
			await linkProgram.mutateAsync({
				universityId,
				studyProgramId: programId,
				tuition: value.tuition ?? undefined,
				capacity: value.capacity ?? undefined,
				accreditation: value.accreditation === NO_ACCREDITATION ? undefined : value.accreditation,
				averageScore: value.averageScore,
			});
		},
		validators: {
			onChange: programDetailsSchema,
		},
	});

	return (
		<form.AppForm>
			<form.Form className={modalFormSurface}>
				<DialogBody>
					{summary}
					<ProgramDetailsFields form={form} fields={programDetailsFieldMap} />
				</DialogBody>

				<DialogFooter className="flex-row flex-wrap justify-between">
					<Button
						type="button"
						size="xs"
						variant="outline"
						className="order-first"
						onClick={() => {
							linkProgram.reset();
							onBack();
						}}
					>
						<ArrowLeftIcon className="size-3.5" />
						Kembali
					</Button>
					<ActionError error={linkProgram.error} />
					<form.SubmitButton isDone={isDone}>Tambah program studi</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
