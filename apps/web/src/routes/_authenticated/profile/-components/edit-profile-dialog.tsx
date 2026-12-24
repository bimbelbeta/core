import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { type } from "arktype";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage, getErrorMessage } from "@/lib/error-message";
import { refreshSession } from "@/lib/get-user";
import { orpc } from "@/lib/orpc";
import { AuthFormField } from "@/routes/_auth/-components/auth-form-field";
import { StudyProgramField, UniversityField } from "../../-components/target-fields";

const editProfileSchema = type({
	name: type("string.trim").to(
		type("1 <= string <= 100")
			.and(/^[^<>\p{Cc}]*$/u)
			.configure({
				message: "Nama lengkap wajib diisi (maksimal 100 karakter, tanpa < atau >)",
			}),
	),
	universityId: "number | null",
	studyProgramId: "number | null",
}).narrow((data, ctx) => {
	if (data.universityId === null || data.studyProgramId !== null) return true;
	return ctx.reject({
		path: ["studyProgramId"],
		message: "Pilih program studi untuk universitas ini.",
	});
});

interface EditProfileValues {
	name: string;
	universityId: number | null;
	studyProgramId: number | null;
}

interface EditProfileDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function EditProfileDialog({ open, onOpenChange }: EditProfileDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>Ubah profil</DialogTitle>
				</DialogHeader>
				{open && <EditProfileForm onClose={() => onOpenChange(false)} />}
			</DialogContent>
		</Dialog>
	);
}

function EditProfileForm({ onClose }: { onClose: () => void }) {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const { data: target } = useQuery(orpc.userSettings.findTarget.queryOptions());
	const queryClient = useQueryClient();
	const router = useRouter();
	const updateTarget = useMutation(
		orpc.userSettings.update.mutationOptions({
			onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.userSettings.findTarget.queryKey() }),
		}),
	);

	const currentName = session?.user.name ?? "";
	const defaultValues: EditProfileValues = {
		name: currentName,
		universityId: target?.university?.id ?? null,
		studyProgramId: target?.studyProgram?.id ?? null,
	};

	const form = useForm({
		defaultValues,
		validators: { onSubmit: editProfileSchema },
		onSubmit: async ({ value: { name, universityId, studyProgramId } }) => {
			const isTargetChanged =
				universityId !== defaultValues.universityId || studyProgramId !== defaultValues.studyProgramId;
			if (isTargetChanged && universityId !== null && studyProgramId !== null) {
				try {
					await updateTarget.mutateAsync({ universityId, studyProgramId });
				} catch (error) {
					toast.error(getErrorMessage(error));
					return;
				}
			}

			if (name.trim() !== currentName) {
				const { error } = await authClient.updateUser({ name: name.trim() });
				if (error) {
					toast.error(getAuthErrorMessage(error));
					return;
				}
				await refreshSession(queryClient);
				await router.invalidate();
			}

			toast.success("Profil berhasil diperbarui");
			onClose();
		},
	});

	return (
		<form
			action={() => {
				void form.handleSubmit();
			}}
			className="flex min-h-0 flex-1 flex-col"
		>
			<DialogBody>
				<form.Field name="name">
					{(field) => (
						<AuthFormField
							name={field.name}
							label="Nama lengkap"
							autoComplete="name"
							value={field.state.value}
							onBlur={field.handleBlur}
							onValueChange={field.handleChange}
							errors={field.state.meta.errors}
						/>
					)}
				</form.Field>
				<form.Field name="universityId">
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
						<form.Field name="studyProgramId">
							{(field) => (
								<StudyProgramField
									universityId={universityId}
									name={field.name}
									value={field.state.value}
									onChange={field.handleChange}
									errors={field.state.meta.errors}
								/>
							)}
						</form.Field>
					)}
				</form.Subscribe>
			</DialogBody>
			<DialogFooter>
				<Button type="button" variant="outline" onClick={onClose}>
					Batal
				</Button>
				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => (
						<Button type="submit" isPending={isSubmitting}>
							Simpan perubahan
						</Button>
					)}
				</form.Subscribe>
			</DialogFooter>
		</form>
	);
}
