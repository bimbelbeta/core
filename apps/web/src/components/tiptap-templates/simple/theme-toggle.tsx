import { useEffect, useState, useSyncExternalStore } from "react";

import { MoonStarIcon } from "@/components/tiptap-icons/moon-star-icon";
import { SunIcon } from "@/components/tiptap-icons/sun-icon";
import { Button } from "@/components/tiptap-ui-primitive/button";

function subscribeColorScheme(onStoreChange: () => void) {
	const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
	mediaQuery.addEventListener("change", onStoreChange);
	return () => mediaQuery.removeEventListener("change", onStoreChange);
}

function getSystemDarkMode() {
	return (
		!!document.querySelector('meta[name="color-scheme"][content="dark"]') ||
		window.matchMedia("(prefers-color-scheme: dark)").matches
	);
}

function getServerDarkMode() {
	return false;
}

export function ThemeToggle() {
	const systemDarkMode = useSyncExternalStore(subscribeColorScheme, getSystemDarkMode, getServerDarkMode);
	const [override, setOverride] = useState<boolean | null>(null);
	const isDarkMode = override ?? systemDarkMode;

	useEffect(() => {
		document.documentElement.classList.toggle("dark", isDarkMode);
	}, [isDarkMode]);

	const toggleDarkMode = () => {
		setOverride(!isDarkMode);
	};

	return (
		<Button onClick={toggleDarkMode} aria-label={`Switch to ${isDarkMode ? "light" : "dark"} mode`} data-style="ghost">
			{isDarkMode ? <MoonStarIcon className="tiptap-button-icon" /> : <SunIcon className="tiptap-button-icon" />}
		</Button>
	);
}
