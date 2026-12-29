import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useEffect, useEffectEvent } from "react";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamQuestions } from "./use-exam-questions";
import { useToggleRaguRagu } from "./use-toggle-ragu-ragu";
import { useTryoutStore } from "./use-tryout-store";

const CHOICE_KEYS: Record<string, number> = {
	a: 0,
	b: 1,
	c: 2,
	d: 3,
	e: 4,
	"1": 0,
	"2": 1,
	"3": 2,
	"4": 3,
	"5": 4,
};

function isEditableTarget(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false;
	const tagName = target.tagName;
	if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return true;
	if (target.isContentEditable) return true;
	return target.closest('[contenteditable]:not([contenteditable="false"]), [role="textbox"]') !== null;
}

function isModalDialogOpen(): boolean {
	return (
		document.querySelector(
			'[role="alertdialog"]:not([hidden]):not([data-closed]), [role="dialog"][aria-modal="true"]:not([hidden]):not([data-closed])',
		) !== null
	);
}

function isTriggerVisible(selector: string): boolean {
	const element = document.querySelector(selector);
	return element instanceof HTMLElement && element.getClientRects().length > 0;
}

export function useExamShortcuts() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const { questions, currentQuestion, currentQuestionIndex } = useExamQuestions();
	const { toggleRaguRagu } = useToggleRaguRagu();
	const setCurrentQuestionId = useTryoutStore((state) => state.setCurrentQuestionId);
	const setDraft = useTryoutStore((state) => state.setDraft);
	const isQuestionGridOpen = useTryoutStore((state) => state.isQuestionGridOpen);
	const isShortcutsOpen = useTryoutStore((state) => state.isShortcutsOpen);
	const toggleQuestionGrid = useTryoutStore((state) => state.toggleQuestionGrid);
	const toggleShortcuts = useTryoutStore((state) => state.toggleShortcuts);

	const isOngoing = data?.currentSubtest?.status === "ongoing";

	const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
		if (!isOngoing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		if (isEditableTarget(event.target) || isModalDialogOpen()) return;

		const key = event.key;
		const lowerKey = key.toLowerCase();
		const targetDialog =
			event.target instanceof HTMLElement ? event.target.closest('[role="dialog"], [role="alertdialog"]') : null;
		const isInsideOtherDialog = targetDialog !== null && !targetDialog.hasAttribute("data-exam-popover");

		if (key === "?") {
			if (isInsideOtherDialog || (!isShortcutsOpen && !isTriggerVisible("[data-exam-shortcuts-trigger]"))) return;
			event.preventDefault();
			event.stopPropagation();
			toggleShortcuts();
			return;
		}

		if (lowerKey === "g") {
			if (
				questions.length === 0 ||
				isInsideOtherDialog ||
				(!isQuestionGridOpen && !isTriggerVisible("[data-exam-grid-trigger]"))
			) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			toggleQuestionGrid();
			return;
		}

		if (isQuestionGridOpen || isShortcutsOpen || targetDialog !== null) return;

		if (key === "ArrowLeft" || lowerKey === "p") {
			const previousQuestion = questions[currentQuestionIndex - 1];
			event.preventDefault();
			event.stopPropagation();
			if (previousQuestion) setCurrentQuestionId(previousQuestion.id);
			return;
		}

		if (key === "ArrowRight" || lowerKey === "n") {
			const nextQuestion = questions[currentQuestionIndex + 1];
			event.preventDefault();
			event.stopPropagation();
			if (nextQuestion) setCurrentQuestionId(nextQuestion.id);
			return;
		}

		if (!currentQuestion) return;

		if (lowerKey === "r" || lowerKey === "f") {
			event.preventDefault();
			event.stopPropagation();
			toggleRaguRagu();
			return;
		}

		const choiceIndex = CHOICE_KEYS[lowerKey];
		if (choiceIndex === undefined || !data) return;

		const choice = currentQuestion.choices[choiceIndex];
		if (!choice) return;

		if (currentQuestion.type === "multiple_choice") {
			event.preventDefault();
			event.stopPropagation();
			setDraft(
				{
					tryoutId,
					attemptId: data.attempt.id,
					questionId: currentQuestion.id,
					answerType: "choice",
					selectedChoiceId: choice.id,
				},
				currentQuestion.userAnswer,
			);
			return;
		}

		if (currentQuestion.type === "multiple_choice_complex") {
			event.preventDefault();
			event.stopPropagation();
			const selectedChoiceIds = currentQuestion.userAnswer.selectedChoiceIds ?? [];
			setDraft(
				{
					tryoutId,
					attemptId: data.attempt.id,
					questionId: currentQuestion.id,
					answerType: "complex",
					selectedChoiceIds: selectedChoiceIds.includes(choice.id)
						? selectedChoiceIds.filter((id) => id !== choice.id)
						: [...selectedChoiceIds, choice.id],
				},
				currentQuestion.userAnswer,
			);
		}
	});

	useEffect(() => {
		if (!isOngoing) return;
		window.addEventListener("keydown", handleKeyDown, true);
		return () => window.removeEventListener("keydown", handleKeyDown, true);
	}, [isOngoing]);
}
