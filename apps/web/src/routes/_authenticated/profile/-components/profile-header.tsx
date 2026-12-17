import { useRouteContext } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { EditProfileDialog } from "./edit-profile-dialog";
import { ProfileAvatar } from "./profile-avatar";

export function ProfileHeader() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const [isEditOpen, setIsEditOpen] = useState(false);

	return (
		<section className="from-primary-600 to-primary-300 md:from-primary-500 flex flex-col items-center gap-3.5 rounded-3xl bg-linear-to-br px-5 py-6 text-center text-white md:flex-row md:gap-6 md:p-8 md:text-left">
			<ProfileAvatar />

			<div className="flex min-w-0 flex-col gap-1.5">
				<Typography variant="subtitle1" as="h1" weight="bold" tone="inverse" className="wrap-break-word">
					{session?.user.name}
				</Typography>
				<p className="text-sm break-all">{session?.user.email}</p>
			</div>

			<Button variant="white" size="sm" className="md:ml-auto" onClick={() => setIsEditOpen(true)}>
				Edit profil
			</Button>

			<EditProfileDialog open={isEditOpen} onOpenChange={setIsEditOpen} />
		</section>
	);
}
