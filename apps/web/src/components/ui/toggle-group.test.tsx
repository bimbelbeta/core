import { afterEach, describe, expect, test } from "bun:test";
import "@/test/dom";

const { act, cleanup, render } = await import("@testing-library/react");
const { createElement } = await import("react");
const { ToggleGroup, ToggleGroupItem } = await import("@/components/ui/toggle-group");

afterEach(cleanup);

const VALUES = ["all", "sd", "smp"];

function renderGroup(disabled?: string) {
	const changes: string[] = [];
	render(
		createElement(
			ToggleGroup,
			{
				defaultValue: "all",
				onValueChange: (next: string | null) => {
					if (next !== null) changes.push(next);
				},
				"aria-label": "Kategori kelas",
			},
			VALUES.map((value) => createElement(ToggleGroupItem, { key: value, value, disabled: value === disabled }, value)),
		),
	);
	return changes;
}

const radios = () => [...document.querySelectorAll<HTMLElement>('[role="radio"]')];
const focusedIndex = () => {
	const active = document.activeElement;
	return active instanceof HTMLElement ? radios().indexOf(active) : -1;
};
const checked = () =>
	radios()
		.filter((radio) => radio.hasAttribute("data-checked"))
		.map((radio) => radio.textContent);

async function press(key: string) {
	await act(async () => {
		document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
		await new Promise((resolve) => setTimeout(resolve, 10));
	});
}

describe("ToggleGroup single", () => {
	test("announces itself as a radiogroup", () => {
		renderGroup();
		expect(document.querySelector('[role="radiogroup"]')?.getAttribute("aria-label")).toBe("Kategori kelas");
		expect(radios()).toHaveLength(VALUES.length);
	});

	test("arrows move the selection, not only the focus", async () => {
		renderGroup();
		radios()[0].focus();
		await press("ArrowRight");
		expect(checked()).toEqual(["sd"]);
		expect(focusedIndex()).toBe(1);
		await press("ArrowRight");
		expect(checked()).toEqual(["smp"]);
	});

	test("wraps at both ends and carries the selection with it", async () => {
		renderGroup();
		radios()[2].focus();
		await press("ArrowRight");
		expect(focusedIndex()).toBe(0);
		expect(checked()).toEqual(["all"]);
		await press("ArrowLeft");
		expect(focusedIndex()).toBe(2);
		expect(checked()).toEqual(["smp"]);
	});

	test("arrowing around never emits the empty value a toggle would", async () => {
		const changes = renderGroup();
		radios()[2].focus();
		for (const key of ["ArrowRight", "ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"]) await press(key);
		expect(changes.length).toBeGreaterThan(0);
		expect(changes).not.toContain("");
		expect(checked()).toHaveLength(1);
	});

	test("skips a disabled item, selection included", async () => {
		renderGroup("sd");
		radios()[0].focus();
		await press("ArrowRight");
		expect(focusedIndex()).toBe(2);
		expect(checked()).toEqual(["smp"]);
	});

	test("leaves modifier chords to the browser", async () => {
		const changes = renderGroup();
		radios()[0].focus();
		await act(async () => {
			document.activeElement?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true, cancelable: true }),
			);
			await new Promise((resolve) => setTimeout(resolve, 10));
		});
		expect(changes).toEqual([]);

		await act(async () => {
			document.activeElement?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
			);
			await new Promise((resolve) => setTimeout(resolve, 10));
		});
		expect(changes).toEqual(["sd"]);
	});
});
