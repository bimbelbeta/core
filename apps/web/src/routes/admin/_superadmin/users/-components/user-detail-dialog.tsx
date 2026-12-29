import { skipToken, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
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
import { useSearchDialog } from "@/hooks/use-search-dialog";
import { orpc } from "@/lib/orpc";
import { UserDetail } from "./user-detail";

interface UserDetailDialogProps {
	openId: string | undefined;
	clear: (ignoreBlocker: boolean) => Promise<void>;
}

export function UserDetailDialog({ openId, clear }: UserDetailDialogProps) {
	const { shownValue: userId, close } = useSearchDialog(openId, clear);
	const { data } = useQuery(
		orpc.admin.users.find.queryOptions({ input: userId === undefined ? skipToken : { userId } }),
	);

	return (
		<Dialog open={openId !== undefined} onOpenChange={(open) => !open && close()}>
			<DialogContent className="sm:max-w-5xl">
				<DialogHeader>
					<DialogTitle className="wrap-anywhere">{data?.user.name ?? "Pengguna"}</DialogTitle>
					<DialogDescription className="wrap-anywhere">{data?.user.email ?? "\u00a0"}</DialogDescription>
				</DialogHeader>
				{userId !== undefined && (
					<>
						<DialogBody>
							<UserDetail userId={userId} />
						</DialogBody>
						<DialogFooter>
							<Button size="xs" render={<Link to="/admin/users/$userId" params={{ userId }} />}>
								Buka pengguna
							</Button>
						</DialogFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}
