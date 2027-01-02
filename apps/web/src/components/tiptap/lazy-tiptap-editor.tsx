import { lazy, Suspense } from "react";
import type { ComponentProps } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type TiptapSimpleEditor from "./tiptap-simple-editor";

const TiptapSimpleEditorLazy = lazy(() => import("./tiptap-simple-editor"));

export const prefetchTiptapEditor = () => {
	void import("./tiptap-simple-editor");
};

export function LazyTiptapEditor(props: ComponentProps<typeof TiptapSimpleEditor>) {
	return (
		<Suspense fallback={<Skeleton className="min-h-[240px] w-full rounded-xl border" />}>
			<TiptapSimpleEditorLazy {...props} />
		</Suspense>
	);
}
