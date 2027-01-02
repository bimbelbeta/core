import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { type } from "arktype";
import type { ReactNode } from "react";
import { useState, useSyncExternalStore } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { useNow } from "@/hooks/use-now";
import { orpc } from "@/lib/orpc";
import { StudyProgramField, UniversityField } from "./target-fields";

const TIME_ELAPSED_BEFORE_SHOWING_AGAIN = 1000 * 60 * 5;

const saveToStorage = createClientOnlyFn((key: string, data: string) => {
	localStorage.setItem(key, data);
});

const subscribeToStorage = () => () => {};

interface TargetSelectionDialogProps {
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}

interface TargetFormValues {
	universityId: number | null;
	studyProgramId: number | null;
}

export function TargetSelectionDialog({ open: controlledOpen, onOpenChange }: TargetSelectionDialogProps = {}) {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const userKey = session?.user?.email || session?.user?.id || "guest";
	const { data } = useQuery(orpc.userSettings.findTarget.queryOptions());

	const now = useNow(TIME_ELAPSED_BEFORE_SHOWING_AGAIN);
	const dismissedAt = useSyncExternalStore(
		subscribeToStorage,
		() => localStorage.getItem(`target-dialog-dismissed-${userKey}`),
		() => null,
	);
	const recentlyDismissed =
		dismissedAt !== null && now - new Date(dismissedAt).getTime() < TIME_ELAPSED_BEFORE_SHOWING_AGAIN;
	const [isDismissed, setIsDismissed] = useState(false);

	const isControlled = controlledOpen !== undefined;
	const open = isControlled ? controlledOpen : !!data && !data.studyProgram && !recentlyDismissed && !isDismissed;

	const dismiss = () => {
		if (isControlled) {
			onOpenChange?.(false);
			return;
		}
		setIsDismissed(true);
		saveToStorage(`target-dialog-dismissed-${userKey}`, new Date().toISOString());
	};

	const handleSaved = () => {
		if (isControlled) {
			onOpenChange?.(false);
			return;
		}
		setIsDismissed(true);
	};

	const hasExistingTarget = Boolean(data?.university && data?.studyProgram);

	return (
		<Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && dismiss()}>
			<DialogContent showCloseButton={true}>
				<DialogHeader>
					<DialogTitle>{hasExistingTarget ? "Ubah target universitas" : "Pilih target universitas"}</DialogTitle>
				</DialogHeader>

				{open && (
					<TargetSelectionForm
						key={`${data?.university?.id ?? "none"}-${data?.studyProgram?.id ?? "none"}`}
						description="Pilih universitas dan program studi yang kamu incar. Data ini akan membantumu memantau perkembangan belajarmu."
						onDismiss={dismiss}
						onSaved={handleSaved}
						cancelLabel={isControlled ? "Batal" : "Nanti aja"}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}

interface TargetSelectionFormProps {
	description?: ReactNode;
	onDismiss?: () => void;
	onSaved: () => void;
	cancelLabel?: string;
	submitLabel?: string;
}

export function TargetSelectionForm({
	description,
	onDismiss,
	onSaved,
	cancelLabel,
	submitLabel = "Simpan",
}: TargetSelectionFormProps) {
	const queryClient = useQueryClient();
	const { data } = useQuery(orpc.userSettings.findTarget.queryOptions());
	const [isDone, showDone] = useDone();

	const updateMutation = useMutation(
		orpc.userSettings.update.mutationOptions({
			onSuccess: async () => {
				await showDone("Target universitas disimpan");
				// Refreshing the target closes the dialog on its own, so it waits for the check.
				await queryClient.invalidateQueries({ queryKey: orpc.userSettings.findTarget.queryKey() });
				onSaved();
			},
		}),
	);

	const defaultValues: TargetFormValues = {
		universityId: data?.university?.id ?? null,
		studyProgramId: data?.studyProgram?.id ?? null,
	};

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			if (!value.universityId || !value.studyProgramId) return;
			await updateMutation.mutateAsync({
				universityId: value.universityId,
				studyProgramId: value.studyProgramId,
			});
		},
	});
	return (
		<form.AppForm>
			<form.Form className={modalFormSurface}>
				<DialogBody>
					{description && <DialogDescription>{description}</DialogDescription>}
					<form.Field
						name="universityId"
						validators={{
							onChange: type("number"),
						}}
					>
						{(field) => (
							<UniversityField
								name={field.name}
								value={field.state.value}
								onChange={(universityId) => {
									field.handleChange(universityId);
									form.setFieldValue("studyProgramId", null);
								}}
							/>
						)}
					</form.Field>

					<form.Subscribe selector={(state) => state.values.universityId}>
						{(universityId) => (
							<form.Field
								name="studyProgramId"
								validators={{
									onChange: type("number"),
								}}
							>
								{(field) => (
									<StudyProgramField
										universityId={universityId}
										name={field.name}
										value={field.state.value}
										onChange={(selectedValue) => field.handleChange(selectedValue)}
									/>
								)}
							</form.Field>
						)}
					</form.Subscribe>
				</DialogBody>

				<DialogFooter>
					<ActionError error={updateMutation.error} />
					{cancelLabel && (
						<Button type="button" variant="outline" onClick={onDismiss} className="sm:w-auto">
							{cancelLabel}
						</Button>
					)}
					<form.Subscribe
						selector={(state) => ({
							isReady: Boolean(state.values.universityId && state.values.studyProgramId),
							isSubmitting: state.isSubmitting,
						})}
					>
						{({ isReady, isSubmitting }) => (
							<Button
								type="submit"
								size="default"
								isPending={isSubmitting}
								isDone={isDone}
								disabled={!isReady}
								className="sm:w-auto"
							>
								{submitLabel}
							</Button>
						)}
					</form.Subscribe>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
