import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { type BodyOutputs, orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useTryoutStore } from "../-hooks/use-tryout-store";
import { QuestionBody } from "./question-body";
import { QuestionFooter } from "./question-footer";
import { QuestionGrid } from "./question-grid";
import { QuestionHeader } from "./question-header";

const EMPTY_QUESTIONS: NonNullable<NonNullable<BodyOutputs["tryout"]["find"]>["currentSubtest"]>["questions"] = [];

export function TryoutQuestions() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);
	const view = useTryoutStore((state) => state.view);
	const hasCurrentQuestion = useTryoutStore((state) => state.currentQuestion !== null);
	const currentQuestionIndex = useTryoutStore((state) => state.currentQuestionIndex);
	const setCurrentQuestionIndex = useTryoutStore((state) => state.setCurrentQuestionIndex);
	const setCurrentQuestion = useTryoutStore((state) => state.setCurrentQuestion);
	const setQuestions = useTryoutStore((state) => state.setQuestions);
	const hydrateAnswers = useTryoutStore((state) => state.hydrateAnswers);
	const showQuestionGrid = useTryoutStore((state) => state.showQuestionGrid);

	const questions = data?.currentSubtest?.questions ?? EMPTY_QUESTIONS;
	const subtestId = data?.currentSubtest?.id;
	const hasInitialized = useRef(false);
	const prevTryoutId = useRef<number | null>(null);
	const prevSubtestId = useRef<number | null>(null);

	useEffect(() => {
		if (prevTryoutId.current !== null && prevTryoutId.current !== tryoutId) {
			useTryoutStore.getState().reset();
			hasInitialized.current = false;
		}
		prevTryoutId.current = tryoutId;
	}, [tryoutId]);

	useEffect(() => {
		if (prevSubtestId.current !== null && prevSubtestId.current !== subtestId) {
			hasInitialized.current = false;
		}
		prevSubtestId.current = subtestId ?? null;
	}, [subtestId]);

	useEffect(() => {
		if (questions.length > 0 && currentQuestionIndex >= questions.length) {
			setCurrentQuestionIndex(questions.length - 1);
		}
	}, [questions.length, currentQuestionIndex, setCurrentQuestionIndex]);

	useEffect(() => {
		setCurrentQuestion(questions[currentQuestionIndex] ?? null);
	}, [questions, currentQuestionIndex, setCurrentQuestion]);

	useEffect(() => {
		setQuestions(questions);
	}, [questions, setQuestions]);

	useEffect(() => {
		if (hasInitialized.current) return;
		hasInitialized.current = true;
		hydrateAnswers(questions);
	}, [questions, hydrateAnswers]);

	if (!data?.currentSubtest || !hasCurrentQuestion || view === "greeting") {
		return null;
	}

	return (
		<div className="flex gap-2 max-lg:flex-col-reverse">
			<Card variant="panel" className="flex-1">
				<QuestionHeader />
				<QuestionBody />
				<QuestionFooter />
			</Card>
			{showQuestionGrid && <QuestionGrid />}
		</div>
	);
}
