import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { probeImageUrl } from "@/components/tiptap/image-url";
import { orpc } from "@/lib/orpc";

const PARALLEL_IMAGE_PROBES = 6;
const IMAGE_CHECK_LIMIT_MS = 20_000;

/** Starts no new probe after the time limit, so a tryout full of slow images cannot stall the check. */
async function checkImages(urls: Set<string>) {
	const queue = urls.values();
	const problems = new Map<string, "brokenImage" | "uncheckedImage">();
	const stopAt = Date.now() + IMAGE_CHECK_LIMIT_MS;
	await Promise.all(
		Array.from({ length: PARALLEL_IMAGE_PROBES }, async () => {
			for (const url of queue) {
				if (Date.now() > stopAt) problems.set(url, "uncheckedImage");
				else if (!(await probeImageUrl(url)).ok) problems.set(url, "brokenImage");
			}
		}),
	);
	return problems;
}

async function findPublishWarnings(tryoutId: number) {
	const { questions } = await orpc.admin.tryout.publishCheck.call({ id: tryoutId });
	const imageProblems = await checkImages(new Set(questions.flatMap((question) => question.imageUrls)));

	return questions.flatMap(({ imageUrls, problems, ...question }) => {
		const allProblems = new Set([...problems, ...imageUrls.flatMap((url) => imageProblems.get(url) ?? [])]);
		return allProblems.size > 0 ? [{ ...question, problems: [...allProblems] }] : [];
	});
}

export type PublishReview = {
	isOpen: boolean;
	warnings: Awaited<ReturnType<typeof findPublishWarnings>>;
	/** Set when the check itself failed. No error and no warnings means the tryout is ready. */
	error: unknown;
	retry: () => Promise<void>;
	answer: (publish: boolean) => void;
};

export function usePublishCheck(tryoutId: number) {
	const [review, setReview] = useState<PublishReview | null>(null);
	const checkMutation = useMutation({ mutationFn: () => findPublishWarnings(tryoutId) });

	const isMountedRef = useRef(false);
	useEffect(() => {
		isMountedRef.current = true;
		return () => {
			isMountedRef.current = false;
		};
	}, []);

	/**
	 * TL;DR: resolves `true` when nothing is wrong, or when the admin publishes anyway from the dialog.
	 * `onDecline` runs before the dialog's question link navigates, unlike code after the `await`.
	 * `asksWhenReady` is for a check the admin did not start with a publish button: it never resolves `true` unasked.
	 */
	function confirmPublish({
		onDecline,
		asksWhenReady = false,
	}: { onDecline?: () => void; asksWhenReady?: boolean } = {}) {
		return new Promise<boolean>((resolve) => {
			let isAnswered = false;

			const answer = (publish: boolean) => {
				isAnswered = true;
				setReview((current) => current && { ...current, isOpen: false });
				if (!publish) onDecline?.();
				resolve(publish);
			};

			const check = async () => {
				try {
					const warnings = await checkMutation.mutateAsync();
					if (isAnswered) return;
					// The admin left during the check, so the publish they walked away from must not happen.
					if (!isMountedRef.current) answer(false);
					else if (warnings.length === 0 && !asksWhenReady) answer(true);
					else setReview({ isOpen: true, warnings, error: null, retry: check, answer });
				} catch (error) {
					if (!isAnswered) setReview({ isOpen: true, warnings: [], error, retry: check, answer });
				}
			};

			void check();
		});
	}

	return { confirmPublish, isChecking: checkMutation.isPending, review };
}
