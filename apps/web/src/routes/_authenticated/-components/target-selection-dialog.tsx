import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { type } from "arktype";
import type { ReactNode } from "react";
import { useState, useSyncExternalStore } from "react";
import { InlineError } from "@/components/shared/error-state";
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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { useAppForm } from "@/hooks/use-app-form";
import { useNow } from "@/hooks/use-now";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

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
	const [closed, setClosed] = useState(false);

	const isControlled = controlledOpen !== undefined;
	const open = isControlled ? controlledOpen : !!data && !data.studyProgram && !recentlyDismissed && !closed;

	const dismiss = () => {
		if (isControlled) {
			onOpenChange?.(false);
			return;
		}
		setClosed(true);
		saveToStorage(`target-dialog-dismissed-${userKey}`, new Date().toISOString());
	};

	const handleSaved = () => {
		if (isControlled) {
			onOpenChange?.(false);
			return;
		}
		setClosed(true);
	};

	const hasExistingTarget = Boolean(data?.university && data?.studyProgram);

	return (
		<Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && dismiss()}>
			<DialogContent showCloseButton={true}>
				<DialogHeader>
					<DialogTitle>
						{hasExistingTarget ? "Ubah target Universitas Kamu" : "Set Target Universitas Kamu"}
					</DialogTitle>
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

	const updateMutation = useMutation(
		orpc.userSettings.update.mutationOptions({
			onSuccess: () => {
				toast.success("Target universitas berhasil disimpan");
				void queryClient.invalidateQueries({ queryKey: orpc.userSettings.findTarget.queryKey() });
				onSaved();
			},
			onError: (error: Error) => {
				toast.error(getErrorMessage(error));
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
			if (!value.universityId || !value.studyProgramId) {
				toast.error("Pilih universitas dan program studi terlebih dahulu.");
				return;
			}
			await updateMutation.mutateAsync({
				universityId: value.universityId,
				studyProgramId: value.studyProgramId,
			});
		},
	});
	const {
		data: universities,
		isPending,
		isLoadingError,
		refetch,
	} = useQuery(orpc.university.list.queryOptions({ input: {} }));

	return (
		<form.AppForm>
			<form.Form className="flex min-h-0 flex-1 flex-col">
				<DialogBody>
					{description && <DialogDescription>{description}</DialogDescription>}
					<form.Field
						name="universityId"
						validators={{
							onChange: type("number"),
						}}
					>
						{(field) => (
							<div className="space-y-2">
								<Label htmlFor={field.name}>
									Universitas
									{isPending && <Spinner className="inline size-3" />}
								</Label>
								<Select
									value={(universities && field.state.value?.toString()) ?? ""}
									onValueChange={(value) => {
										const prevUniversityId = field.state.value;
										field.handleChange(Number.parseInt(value, 10));
										form.setFieldValue("studyProgramId", null);
										if (prevUniversityId) {
											queryClient.removeQueries({
												queryKey: orpc.university.listProgramsByUniversity.queryKey({
													input: { universityId: prevUniversityId },
												}),
											});
										}
									}}
									disabled={!universities?.items.length}
								>
									<SelectTrigger id={field.name} className="w-full">
										<SelectValue placeholder="Pilih universitas" />
									</SelectTrigger>
									<SelectContent>
										{universities?.items?.map((uni) => (
											<SelectItem key={uni.id} value={uni.id.toString()}>
												{uni.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								{isLoadingError && <InlineError title="Daftar universitas gagal dimuat" onRetry={refetch} />}
								{universities?.items && universities.items.length < 1 && (
									<Typography variant="caption" tone="destructive">
										Belum ada daftar universitas. Coba muat ulang halaman nanti.
									</Typography>
								)}
							</div>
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
										onChange={(val) => field.handleChange(val)}
									/>
								)}
							</form.Field>
						)}
					</form.Subscribe>
				</DialogBody>

				<DialogFooter>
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
							<Button type="submit" size="default" isPending={isSubmitting} disabled={!isReady} className="sm:w-auto">
								{submitLabel}
							</Button>
						)}
					</form.Subscribe>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}

function StudyProgramField({
	universityId,
	name,
	value,
	onChange,
}: {
	universityId: number | null;
	name: string;
	value: number | null;
	onChange: (value: number) => void;
}) {
	const {
		data: studyPrograms,
		isFetching,
		isLoadingError,
		refetch,
	} = useQuery(
		orpc.university.listProgramsByUniversity.queryOptions({
			input: { universityId: universityId ?? 0 },
			enabled: universityId !== null,
		}),
	);

	return (
		<div className="space-y-2">
			<Label htmlFor={name}>
				Program studi
				{isFetching && <Spinner className="inline size-3" />}
			</Label>
			<Select
				value={(studyPrograms && value?.toString()) ?? ""}
				onValueChange={(val) => onChange(Number.parseInt(val, 10))}
				disabled={isFetching || !studyPrograms?.items}
			>
				<SelectTrigger id={name} className="w-full">
					<SelectValue placeholder={universityId === null ? "Pilih universitas dulu" : "Pilih program studi"} />
				</SelectTrigger>
				<SelectContent>
					{studyPrograms?.items?.map((program) => (
						<SelectItem key={program.id} value={program.id.toString()}>
							{program.name}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			{isLoadingError && <InlineError title="Daftar program studi gagal dimuat" onRetry={refetch} />}
			{studyPrograms?.items && studyPrograms.items.length < 1 && (
				<Typography variant="caption" tone="destructive">
					Belum ada daftar program studi untuk universitas ini. Pilih universitas lain atau coba lagi nanti.
				</Typography>
			)}
		</div>
	);
}
