import { useRouteContext } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/formatter";

export function ProfileAvatar() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const name = session?.user.name ?? "";
	const image = session?.user.image;

	return (
		<Avatar variant="profile">
			{image && <AvatarImage src={image} alt={`Foto profil ${name}`} referrerPolicy="no-referrer" />}
			<AvatarFallback variant="profile">
				<span aria-hidden="true">{getInitials(name) || "U"}</span>
				{name && <span className="sr-only">{name}</span>}
			</AvatarFallback>
		</Avatar>
	);
}
