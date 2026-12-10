import { PageBanner } from "@/components/ui/page-banner";
import { useIsAdmin } from "@/hooks/use-is-admin";

export function SubjectHeader() {
	const isAdmin = useIsAdmin();

	return isAdmin ? (
		<PageBanner
			title="Hi Min, ini Subject-Subject Bimbel Beta"
			description="Pilih subject-subject yang ingin diubah, dihapus, atau ditambahkan"
		/>
	) : (
		<PageBanner
			title="Kelas-Kelas Bimbel Beta"
			description="Ikuti kelas belajar untuk meningkatkan pengetahuan"
			backdrop="/images/dashboard-card-1.png"
		/>
	);
}
