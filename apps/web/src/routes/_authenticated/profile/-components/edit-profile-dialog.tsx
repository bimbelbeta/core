import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { type } from "arktype";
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
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/error-message";
import { refreshSession } from "@/lib/get-user";
import { AuthFormField } from "@/routes/_auth/-components/auth-form-field";

const editProfileSchema = type({
	name: type("string.trim").to(
		type("1 <= string <= 100")
			.and(/^[^<>\p{Cc}]*$/u)
			.configure({
				message: "Nama lengkap wajib diisi (maksimal 100 karakter, tanpa < atau >)",
			}),
	),
});

interface EditProfileDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function EditProfileDialog({ open, onOpenChange }: EditProfileDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent showCloseButton>
				<DialogHeader>
					<DialogTitle>Edit profil</DialogTitle>
				</DialogHeader>
				{open && <EditProfileForm onSaved={() => onOpenChange(false)} />}
			</DialogContent>
		</Dialog>
	);
}

function EditProfileForm({ onSaved }: { onSaved: () => void }) {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const queryClient = useQueryClient();
	const router = useRouter();

	const form = useForm({
		defaultValues: { name: session?.user.name ?? "" },
		validators: { onSubmit: editProfileSchema },
		onSubmit: async ({ value }) => {
			const { error } = await authClient.updateUser({ name: value.name.trim() });
			if (error) {
				toast.error(getAuthErrorMessage(error));
				return;
			}
			await refreshSession(queryClient);
			await router.invalidate();
			toast.success("Profil berhasil diperbarui");
			onSaved();
		},
	});

	return (
		<form
			action={() => {
				void form.handleSubmit();
			}}
		>
			<DialogBody>
				<div className="flex flex-col gap-4">
					<DialogDescription>Perbarui nama yang tampil di akunmu.</DialogDescription>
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
				</div>
			</DialogBody>
			<DialogFooter>
				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => (
						<Button type="submit" isPending={isSubmitting}>
							Simpan
						</Button>
					)}
				</form.Subscribe>
			</DialogFooter>
		</form>
	);
}
