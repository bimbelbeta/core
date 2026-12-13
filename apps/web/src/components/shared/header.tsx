import { ROLES } from "@bimbelbeta/contract/common/roles";
import { Link } from "@tanstack/react-router";
import { authClient } from "@/lib/auth-client";
import { Button } from "../ui/button";

export default function Header() {
	const session = authClient.useSession();

	return (
		<div className="pt-safe fixed inset-x-0 top-0 z-50 mx-auto flex min-h-20 max-w-7xl flex-row items-center justify-between gap-8 rounded-lg bg-transparent px-6 backdrop-blur-lg md:px-8">
			<Link to="/" className="shrink-0 leading-none font-bold">
				<span className="text-secondary-900">Bimbel</span>
				<span className="text-tertiary-1000">Beta</span>
			</Link>
			<div className="flex items-center gap-2.5">
				{session.data?.user ? (
					<>
						{(session.data?.user.role === ROLES.ADMIN || session.data?.user.role === ROLES.SUPER_ADMIN) && (
							<Button variant={"default"} render={<Link to="/admin" />}>
								Sini, min!
							</Button>
						)}
						<Button variant={"outline"} render={<Link to="/dashboard" />}>
							Lanjut Belajar
						</Button>
					</>
				) : (
					<>
						<Button variant="auth" size="xl" className="md:w-51" render={<Link to="/register" />}>
							Daftar
						</Button>
						<Button variant="outline-subtle" size="xl" className="md:w-51" render={<Link to="/login" />}>
							Masuk
						</Button>
					</>
				)}
			</div>
		</div>
	);
}
