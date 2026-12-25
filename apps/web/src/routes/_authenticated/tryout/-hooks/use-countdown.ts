import { useNow } from "@/hooks/use-now";

const PLACEHOLDER_MS = 24 * 60 * 60 * 1000;

type CountdownTarget = Date | string | number | null;

const useCountdown = (targetDate: CountdownTarget) => {
	const now = useNow();
	const countDownDate = targetDate === null ? now + PLACEHOLDER_MS : new Date(targetDate).getTime();
	const remainingMs = Math.max(countDownDate - now, 0);

	return {
		...getReturnValues(remainingMs),
		remainingMs,
		isExpired: targetDate !== null && remainingMs === 0,
	};
};

const getReturnValues = (countDown: number) => {
	const days = Math.floor(countDown / (1000 * 60 * 60 * 24));
	const hours = Math.floor((countDown % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
		.toString()
		.padStart(2, "0");
	const minutes = Math.floor((countDown % (1000 * 60 * 60)) / (1000 * 60))
		.toString()
		.padStart(2, "0");
	const seconds = Math.floor((countDown % (1000 * 60)) / 1000)
		.toString()
		.padStart(2, "0");

	return { days, hours, minutes, seconds };
};

export default useCountdown;
