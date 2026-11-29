import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { type } from "arktype";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";

const TIME_ELAPSED_BEFORE_SHOWING_AGAIN = 1000 * 60 * 5;

const saveToStorage = createClientOnlyFn((key: string, data: string) => {
	localStorage.setItem(key, data);
});

const subscribeToStorage = () => () => {};

export function TargetSelectionDialog() {
	const queryClient = useQueryClient();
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
	const open = !!data && !data.studyProgram && !recentlyDismissed && !closed;

	const updateMutation = useMutation(
		orpc.userSettings.update.mutationOptions({
			onSuccess: () => {
				setClosed(true);
				queryClient.invalidateQueries({ queryKey: orpc.userSettings.findTarget.queryKey() });
			},
			onError: (error: Error) => {
				toast.error(error.message || "Gagal menyimpan target");
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			universityId: null as number | null,
			studyProgramId: null as number | null,
		},
		onSubmit: async ({ value }) => {
			if (!value.universityId || !value.studyProgramId) {
				toast.error("Mohon pilih universitas dan program studi");
				return;
			}
			updateMutation.mutate({
				universityId: value.universityId,
				studyProgramId: value.studyProgramId,
			});
		},
	});
	const { data: universities, isPending } = useQuery(orpc.university.list.queryOptions({ input: {} }));

	const dismiss = () => {
		setClosed(true);
		saveToStorage(`target-dialog-dismissed-${userKey}`, new Date().toISOString());
	};

	return (
		<Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && dismiss()}>
			<DialogContent showCloseButton={true}>
				<DialogHeader>
					<DialogTitle>Set Target Universitas Kamu</DialogTitle>
					<DialogDescription>
						Pilih universitas dan program studi yang kamu incar. Data ini akan membantumu memantau perkembangan
						belajarmu.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={(e) => {
						e.preventDefault();
						form.handleSubmit();
					}}
					className="space-y-6"
				>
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
									value={field.state.value?.toString() ?? ""}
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
									disabled={isPending || (universities?.items && universities.items.length < 1)}
								>
									<SelectTrigger id={field.name}>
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
								{universities?.items && universities.items.length < 1 && (
									<Typography variant="caption" tone="destructive">
										Belum ada data Universitas. Silahkan coba lagi nanti
									</Typography>
								)}
							</div>
						)}
					</form.Field>

					<form.Subscribe selector={(state) => state.values.universityId}>
						{(universityId) => {
							// oxlint-disable-next-line react/rules-of-hooks -- form.Subscribe creates a new component context where hooks are valid
							const { data: studyPrograms, isFetching } = useQuery(
								orpc.university.listProgramsByUniversity.queryOptions({
									input: { universityId: universityId ?? 0 },
									enabled: universityId !== null,
								}),
							);

							return (
								<form.Field
									name="studyProgramId"
									validators={{
										onChange: type("number"),
									}}
								>
									{(field) => (
										<div className="space-y-2">
											<Label htmlFor={field.name}>
												Program Studi
												{isFetching && <Spinner className="inline size-3" />}
											</Label>
											<Select
												value={field.state.value?.toString() ?? ""}
												onValueChange={(value) => field.handleChange(Number.parseInt(value, 10))}
												disabled={isFetching || !studyPrograms?.items}
											>
												<SelectTrigger id={field.name}>
													<SelectValue
														placeholder={!studyPrograms?.items ? "Pilih universitas dulu" : "Pilih program studi"}
													/>
												</SelectTrigger>
												<SelectContent>
													{studyPrograms?.items?.map((program) => (
														<SelectItem key={program.id} value={program.id.toString()}>
															{program.name}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
											{studyPrograms?.items && studyPrograms.items.length < 1 && (
												<Typography variant="caption" tone="destructive">
													Belum ada data Program Studi untuk Universitas ini. Silahkan coba lagi nanti
												</Typography>
											)}
										</div>
									)}
								</form.Field>
							);
						}}
					</form.Subscribe>

					<div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
						<Button type="button" variant="outline" onClick={dismiss} className="sm:w-auto">
							Nanti aja
						</Button>
						<form.Subscribe>
							{(state) => (
								<Button
									isPending={updateMutation.isPending}
									type="submit"
									className={cn("sm:w-auto", updateMutation.isPending && "cursor-not-allowed")}
									disabled={!state.canSubmit}
								>
									{"Simpan"}
								</Button>
							)}
						</form.Subscribe>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
