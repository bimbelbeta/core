import { useRouteContext } from "@tanstack/react-router";
import { Typography } from "@/components/ui/typography";
import { ProfileAvatar } from "./profile-avatar";

export function ProfileHeader() {
	const { session } = useRouteContext({ from: "/_authenticated" });

	return (
		<section className="from-primary-600 to-primary-300 md:from-primary-500 flex flex-col items-center gap-3.5 rounded-xl bg-linear-to-br px-5 py-6 text-center text-white md:flex-row md:gap-6 md:p-8 md:text-left">
			<ProfileAvatar />

			<div className="flex min-w-0 flex-col gap-1.5">
				<Typography variant="subtitle1" as="h1" weight="bold" tone="inverse" className="wrap-break-word">
					{session?.user.name}
				</Typography>
				<p className="text-sm break-all">{session?.user.email}</p>
			</div>
		</section>
	);
}
