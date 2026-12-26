import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useAppForm } from "@/hooks/use-app-form";
import { getErrorMessage } from "@/lib/error-message";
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
	const linkProgram = useMutation(
		orpc.admin.university.universityPrograms.create.mutationOptions({
			onSuccess: () => {
				toast.success("Program studi berhasil ditambahkan ke universitas");
				onSuccess();
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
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
			<form.Form className="flex min-h-0 flex-1 flex-col">
				<DialogBody>
					{summary}
					<ProgramDetailsFields form={form} fields={programDetailsFieldMap} />
				</DialogBody>

				<DialogFooter className="flex-row justify-between">
					<Button type="button" size="xs" variant="outline" onClick={onBack} className="mr-auto">
						<ArrowLeftIcon className="size-3.5" />
						Kembali
					</Button>
					<form.SubmitButton>Tambah program studi</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
