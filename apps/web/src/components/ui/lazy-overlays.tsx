import { lazy, Suspense, useSyncExternalStore } from "react";
import { confirmOverlayHost } from "./confirm";
import { toastOverlayHost } from "./toast-trigger";

const Toaster = lazy(() => import("./toast").then((module) => ({ default: module.Toaster })));
const ConfirmHost = lazy(() => import("./alert-dialog").then((module) => ({ default: module.ConfirmHost })));

function getServerSnapshot() {
	return false;
}

function handleToasterMounted() {
	toastOverlayHost.markMounted();
	return toastOverlayHost.markUnmounted;
}

function handleConfirmHostMounted() {
	confirmOverlayHost.markMounted();
	return confirmOverlayHost.markUnmounted;
}

function LazyToaster() {
	const isToasterRequested = useSyncExternalStore(
		toastOverlayHost.subscribe,
		toastOverlayHost.isRequested,
		getServerSnapshot,
	);
	if (!isToasterRequested) return null;
	return (
		<Suspense fallback={null}>
			<Toaster onReady={handleToasterMounted} />
		</Suspense>
	);
}

function LazyConfirmHost() {
	const isConfirmHostRequested = useSyncExternalStore(
		confirmOverlayHost.subscribe,
		confirmOverlayHost.isRequested,
		getServerSnapshot,
	);
	if (!isConfirmHostRequested) return null;
	return (
		<Suspense fallback={null}>
			<ConfirmHost onReady={handleConfirmHostMounted} />
		</Suspense>
	);
}

export { LazyConfirmHost, LazyToaster };
