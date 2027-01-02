export function createLazyOverlayHost() {
	let isHostRequested = false;
	let isHostMounted = false;
	const mountListeners = new Set<() => void>();
	const pendingMountResolvers = new Set<() => void>();

	const subscribe = (listener: () => void) => {
		mountListeners.add(listener);
		return () => {
			mountListeners.delete(listener);
		};
	};

	const isRequested = () => isHostRequested;

	const markMounted = () => {
		isHostMounted = true;
		for (const resolve of pendingMountResolvers) {
			resolve();
		}
		pendingMountResolvers.clear();
	};

	const markUnmounted = () => {
		isHostMounted = false;
	};

	const ensureMounted = () => {
		if (!isHostRequested) {
			isHostRequested = true;
			for (const listener of mountListeners) {
				listener();
			}
		}
		if (isHostMounted) {
			return Promise.resolve();
		}
		return new Promise<void>((resolve) => {
			pendingMountResolvers.add(resolve);
		});
	};

	return { subscribe, isRequested, markMounted, markUnmounted, ensureMounted };
}
