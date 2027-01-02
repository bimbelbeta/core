import { lazy, Suspense, useSyncExternalStore } from "react";
import {
	isConfirmHostRequested,
	markConfirmHostReady,
	markConfirmHostUnmounted,
	subscribeConfirmHost,
} from "./confirm";
import { isToasterRequested, markToasterReady, markToasterUnmounted, subscribeToaster } from "./toast-trigger";

const Toaster = lazy(() => import("./toast").then((module) => ({ default: module.Toaster })));
const ConfirmHost = lazy(() => import("./alert-dialog").then((module) => ({ default: module.ConfirmHost })));

function getServerSnapshot() {
	return false;
}

function onToasterReady() {
	markToasterReady();
	return markToasterUnmounted;
}

function onConfirmHostReady() {
	markConfirmHostReady();
	return markConfirmHostUnmounted;
}

function LazyToaster() {
	const requested = useSyncExternalStore(subscribeToaster, isToasterRequested, getServerSnapshot);
	if (!requested) return null;
	return (
		<Suspense fallback={null}>
			<Toaster onReady={onToasterReady} />
		</Suspense>
	);
}

function LazyConfirmHost() {
	const requested = useSyncExternalStore(subscribeConfirmHost, isConfirmHostRequested, getServerSnapshot);
	if (!requested) return null;
	return (
		<Suspense fallback={null}>
			<ConfirmHost onReady={onConfirmHostReady} />
		</Suspense>
	);
}

export { LazyConfirmHost, LazyToaster };
