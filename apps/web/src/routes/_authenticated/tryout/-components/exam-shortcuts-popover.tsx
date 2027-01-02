import { QuestionMarkIcon, XCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { useTryoutStore } from "../-hooks/use-tryout-store";

interface ShortcutItem {
	label: string;
	groups: string[][];
}

const SHORTCUT_ITEMS: ShortcutItem[] = [
	{
		label: "Pilih atau ubah jawaban",
		groups: [
			["A", "E"],
			["1", "5"],
		],
	},
	{ label: "Soal sebelumnya", groups: [["←"], ["P"]] },
	{ label: "Soal selanjutnya", groups: [["→"], ["N"]] },
	{ label: "Tandai Ragu-ragu", groups: [["R"], ["F"]] },
	{ label: "Buka Daftar soal", groups: [["G"]] },
	{ label: "Tampilkan pintasan ini", groups: [["?"]] },
];

function Kbd({ children }: { children: string }) {
	return (
		<kbd className="bg-muted text-muted-foreground inline-flex min-w-6 items-center justify-center rounded-xs border px-1.5 py-0.5 font-sans text-xs font-medium tabular-nums">
			{children}
		</kbd>
	);
}

export function ExamShortcutsPopover() {
	const isOpen = useTryoutStore((state) => state.isShortcutsOpen);
	const setOpen = useTryoutStore((state) => state.setShortcutsOpen);

	return (
		<div className="max-sm:hidden pointer-coarse:hidden">
			<Popover open={isOpen} onOpenChange={setOpen}>
				<PopoverTrigger
					data-exam-shortcuts-trigger=""
					render={<Button variant="outline-secondary" size="icon-xs" aria-label="Pintasan keyboard" />}
				>
					<QuestionMarkIcon />
				</PopoverTrigger>
				<PopoverContent align="end" data-exam-popover="" className="w-80">
					<div className="flex items-center justify-between gap-4">
						<Typography variant="card">Pintasan keyboard</Typography>
						<PopoverClose
							aria-label="Tutup pintasan keyboard"
							className="-m-2 inline-flex size-10 items-center justify-center"
						>
							<XCircleIcon className="size-6" />
						</PopoverClose>
					</div>
					<Separator className="my-3" />
					<ul className="flex flex-col gap-2.5">
						{SHORTCUT_ITEMS.map((item) => (
							<li key={item.label} className="flex items-center justify-between gap-3 text-sm">
								<span className="text-foreground min-w-0">{item.label}</span>
								<span className="flex shrink-0 items-center gap-1.5">
									{item.groups.map((group, groupIndex) => (
										<span key={group.join("-")} className="flex items-center gap-1">
											{groupIndex > 0 && <span className="text-muted-foreground text-xs">/</span>}
											{group.length === 2 ? (
												<>
													<Kbd>{group[0] ?? ""}</Kbd>
													<span className="text-muted-foreground text-xs">–</span>
													<Kbd>{group[1] ?? ""}</Kbd>
												</>
											) : (
												<Kbd>{group[0] ?? ""}</Kbd>
											)}
										</span>
									))}
								</span>
							</li>
						))}
					</ul>
				</PopoverContent>
			</Popover>
		</div>
	);
}
