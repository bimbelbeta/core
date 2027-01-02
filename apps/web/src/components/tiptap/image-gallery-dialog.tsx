import { ImagesIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadMore } from "@/components/shared/load-more";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/search-input";
import { Spinner } from "@/components/ui/spinner";
import { ToolbarButton } from "@/components/ui/toolbar";
import { orpc } from "@/lib/orpc";

const LABEL = "Pilih gambar dari bank soal";

function ImageGalleryGrid({ search, onPick }: { search: string; onPick: (url: string) => void }) {
	const images = useInfiniteQuery(
		orpc.admin.tryout.questions.listImages.infiniteOptions({
			input: (pageParam) => ({ after: pageParam || undefined, limit: 24, search: search || undefined }),
			getNextPageParam: (lastPage) =>
				lastPage.pageInfo.hasNextPage ? (lastPage.pageInfo.endCursor ?? undefined) : undefined,
			initialPageParam: "",
		}),
	);

	const items = images.data?.pages.flatMap((page) => page.items) ?? [];

	if (images.isPending) return <Spinner className="mx-auto my-10" />;
	if (images.isLoadingError) {
		return <ErrorState title="Gambar gagal dimuat" error={images.error} onRetry={images.refetch} />;
	}
	if (items.length === 0) {
		return (
			<p className="text-muted-foreground py-10 text-center text-sm">
				{search ? `Tidak ada gambar untuk "${search}". Coba kata kunci lain.` : "Belum ada gambar di bank soal."}
			</p>
		);
	}

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain">
			<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
				{items.map((image) => (
					<li key={image.url} className="min-w-0">
						<button
							type="button"
							onClick={() => onPick(image.url)}
							className="hover:border-secondary-700 focus-visible:ring-ring/50 flex w-full cursor-(--cursor-interactive) flex-col overflow-hidden rounded-lg border bg-white text-left transition-[border-color,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-97 motion-reduce:transition-none"
						>
							<img
								src={image.url}
								alt={image.questionPreview}
								loading="lazy"
								referrerPolicy="no-referrer"
								className="bg-muted aspect-video w-full object-contain"
							/>
							<span className="text-muted-foreground line-clamp-2 min-w-0 px-2 py-1.5 text-xs break-words tabular-nums">
								#{image.questionId} · {image.questionPreview}
							</span>
						</button>
					</li>
				))}
			</ul>
			<LoadMore query={images} errorTitle="Gambar berikutnya gagal dimuat">
				<Spinner className="mx-auto shrink-0" />
			</LoadMore>
		</div>
	);
}

export function ImageGalleryDialog({ editor }: { editor: Editor }) {
	const [isOpen, setIsOpen] = useState(false);
	const [search, setSearch] = useState("");

	const handlePick = (url: string) => {
		editor.chain().focus().setImage({ src: url }).run();
		setIsOpen(false);
		setSearch("");
	};

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<ToolbarButton render={<DialogTrigger />} aria-label={LABEL} title={LABEL}>
				<ImagesIcon />
			</ToolbarButton>
			<DialogContent size="xl" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>{LABEL}</DialogTitle>
				</DialogHeader>
				<DialogBody className="overflow-hidden">
					<SearchInput
						value={search}
						onChange={setSearch}
						debounceMs={300}
						placeholder="Cari soal atau URL"
						className="shrink-0"
					/>
					{isOpen && <ImageGalleryGrid search={search.trim()} onPick={handlePick} />}
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
