import { useRouteContext } from "@tanstack/react-router";
import { getInitials } from "@/lib/formatter";

export function ProfileAvatar() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const name = session?.user.name ?? "";
	const image = session?.user.image;

	return (
		<div className="bg-secondary-800 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-3 border-white text-3xl font-bold text-white">
			{image ? (
				<img src={image} alt={`Foto profil ${name}`} className="size-full object-cover" />
			) : (
				getInitials(name) || "U"
			)}
		</div>
	);
}
