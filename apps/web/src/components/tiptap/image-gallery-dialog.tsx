import { ImagesIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useDebounceValue } from "@/hooks/use-debounce-value";
import { orpc } from "@/lib/orpc";

const LABEL = "Pilih Gambar dari Bank Soal";

function ImageGalleryGrid({ search, onPick }: { search: string; onPick: (url: string) => void }) {
	const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(
		orpc.admin.tryout.questions.listImages.infiniteOptions({
			input: (pageParam) => ({ after: pageParam || undefined, limit: 24, search: search || undefined }),
			getNextPageParam: (lastPage) =>
				lastPage.pageInfo.hasNextPage ? (lastPage.pageInfo.endCursor ?? undefined) : undefined,
			initialPageParam: "",
		}),
	);

	const images = data?.pages.flatMap((page) => page.items) ?? [];

	if (isPending) return <Spinner className="mx-auto my-10" />;
	if (isError) return <p className="text-destructive py-10 text-center text-sm">Gagal memuat gambar bank soal.</p>;
	if (images.length === 0) {
		return <p className="text-muted-foreground py-10 text-center text-sm">Belum ada gambar di bank soal.</p>;
	}

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
			<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
				{images.map((image) => (
					<li key={image.url}>
						<button
							type="button"
							onClick={() => onPick(image.url)}
							className="hover:border-secondary-700 focus-visible:ring-ring/50 flex w-full cursor-(--cursor-interactive) flex-col overflow-hidden rounded-lg border bg-white text-left transition-[border-color,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-97"
						>
							<img
								src={image.url}
								alt={image.questionPreview}
								loading="lazy"
								referrerPolicy="no-referrer"
								className="bg-muted aspect-video w-full object-contain"
							/>
							<span className="text-muted-foreground line-clamp-2 px-2 py-1.5 text-xs tabular-nums">
								#{image.questionId} · {image.questionPreview}
							</span>
						</button>
					</li>
				))}
			</ul>
			{hasNextPage && (
				<Button
					type="button"
					variant="outline"
					size="xs"
					isPending={isFetchingNextPage}
					onClick={() => fetchNextPage()}
					className="self-center"
				>
					Muat lebih banyak
				</Button>
			)}
		</div>
	);
}

export function ImageGalleryDialog({ editor }: { editor: Editor }) {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebounceValue(search.trim(), 300);

	const handlePick = (url: string) => {
		editor.chain().focus().setImage({ src: url }).run();
		setOpen(false);
		setSearch("");
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger render={<Button type="button" variant="ghost" size="icon-xs" aria-label={LABEL} title={LABEL} />}>
				<ImagesIcon />
			</DialogTrigger>
			<DialogContent size="xl" aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>{LABEL}</DialogTitle>
				</DialogHeader>
				<DialogBody className="overflow-hidden">
					<div className="relative shrink-0">
						<MagnifyingGlassIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
						<Input
							value={search}
							onChange={(event) => setSearch(event.target.value)}
							placeholder="Cari soal atau URL"
							className="pl-9"
						/>
					</div>
					{open && <ImageGalleryGrid search={debouncedSearch} onPick={handlePick} />}
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
