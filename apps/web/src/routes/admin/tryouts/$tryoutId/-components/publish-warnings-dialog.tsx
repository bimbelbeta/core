import { CaretRightIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Item, ItemContent } from "@/components/ui/item";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { openInDialog } from "@/lib/open-in-dialog";
import { orpc } from "@/lib/orpc";
import type { PublishReview } from "../../-hooks/use-publish-check";

const PROBLEM_LABELS = {
	missingDiscussion: "Belum ada pembahasan",
	duplicateChoices: "Ada pilihan jawaban yang sama",
	brokenImage: "Gambar gagal dimuat",
	uncheckedImage: "Gambar belum sempat diperiksa",
};

export function PublishWarningsDialog({
	tryoutId,
	review,
	isRetrying,
}: {
	tryoutId: number;
	review: PublishReview | null;
	isRetrying: boolean;
}) {
	const navigate = useNavigate();
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	if (!data || !review) return null;

	const isReady = !review.error && review.warnings.length === 0;
	const subtests = new Map(review.warnings.map((warning) => [warning.subtestId, warning.subtestName]));

	return (
		<AlertDialog open={review.isOpen} onOpenChange={(open) => !open && review.answer(false)}>
			<AlertDialogContent className="text-left">
				<AlertDialogHeader>
					<AlertDialogTitle className="wrap-anywhere">
						{review.error
							? `“${data.tryout.title}” belum bisa diperiksa`
							: isReady
								? `“${data.tryout.title}” siap diterbitkan`
								: `“${data.tryout.title}” punya ${review.warnings.length} soal yang perlu diperiksa`}
					</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					{review.error ? (
						<AlertDialogDescription>{getErrorMessage(review.error)}</AlertDialogDescription>
					) : isReady ? (
						<AlertDialogDescription>Semua soal yang ditandai sudah diperbaiki.</AlertDialogDescription>
					) : (
						Array.from(subtests, ([subtestId, subtestName]) => (
							<section key={subtestId} className="flex flex-col gap-2">
								<Typography variant="body" weight="semibold" className="wrap-anywhere">
									{subtestName}
								</Typography>
								{review.warnings
									.filter((warning) => warning.subtestId === subtestId)
									.map((warning) => {
										const destination = linkOptions({
											to: "/admin/tryouts/$tryoutId",
											params: { tryoutId: tryoutId.toString() },
											search: { tab: "subtests", subtest: subtestId, question: warning.id, fromPublishCheck: true },
										});

										return (
											<Item
												key={warning.id}
												variant="muted"
												size="sm"
												render={
													<Link
														{...destination}
														onClick={(event) =>
															openInDialog(event, () => {
																review.answer(false);
																void navigate(destination);
															})
														}
													/>
												}
											>
												<ItemContent className="min-w-0">
													<TableRowStack
														title={`Soal ${warning.position}`}
														subtitle={warning.problems.map((problem) => PROBLEM_LABELS[problem]).join(" · ")}
													/>
												</ItemContent>
												<CaretRightIcon className="text-muted-foreground size-3.5 shrink-0" />
											</Item>
										);
									})}
							</section>
						))
					)}
				</AlertDialogBody>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Batal</AlertDialogCancel>
					{Boolean(review.error) && (
						<Button size="xs" variant="outline" isPending={isRetrying} onClick={() => void review.retry()}>
							Periksa ulang
						</Button>
					)}
					<Button size="xs" onClick={() => review.answer(true)}>
						{isReady ? "Terbitkan tryout" : "Terbitkan tetap"}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
