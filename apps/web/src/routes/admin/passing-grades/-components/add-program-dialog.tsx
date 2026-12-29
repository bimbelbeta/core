import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Stepper,
	StepperIndicator,
	StepperItem,
	StepperList,
	StepperPanel,
	StepperTitle,
	StepperTrigger,
} from "@/components/ui/stepper";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { CreateProgramTab } from "./create-program-tab";
import { ProgramDetailsStep } from "./program-details-step";
import { SearchProgramTab } from "./search-program-tab";

interface AddProgramDialogProps {
	universityId: number;
	onSuccess: () => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

const STEPS = [
	{ value: "select", label: "Pilih program" },
	{ value: "details", label: "Detail" },
] as const;

type AddProgramStep = (typeof STEPS)[number]["value"];

export function AddProgramDialog({ universityId, onSuccess, open, onOpenChange }: AddProgramDialogProps) {
	const [step, setStep] = useState<AddProgramStep>("select");
	const [activeTab, setActiveTab] = useState<"search" | "create">("search");
	const [selectedProgram, setSelectedProgram] = useState<{ id: number; name: string } | null>(null);

	const stepIndex = STEPS.findIndex((item) => item.value === step);

	const handleOpenChange = (isOpen: boolean) => {
		onOpenChange(isOpen);
		if (!isOpen) {
			setStep("select");
			setActiveTab("search");
			setSelectedProgram(null);
		}
	};

	const handleProgramSelect = (program: { id: number; name: string }) => {
		setSelectedProgram(program);
		setStep("details");
	};

	const handleBack = () => {
		setStep("select");
	};

	const handleSuccess = () => {
		onSuccess();
		onOpenChange(false);
		setStep("select");
		setActiveTab("search");
		setSelectedProgram(null);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger render={<Button size="xs" />}>Tambah program studi</DialogTrigger>
			<DialogContent size="xl">
				<Stepper<AddProgramStep>
					aria-label="Langkah tambah program studi"
					value={step}
					onValueChange={(next, details) => {
						if (next === "details" && !selectedProgram) {
							details.cancel();
							return;
						}
						if (next) setStep(next);
					}}
					className="flex min-h-0 flex-1 flex-col"
				>
					<DialogHeader>
						<DialogTitle>Tambah program studi</DialogTitle>
						<DialogDescription className="sr-only">Tambah program studi ke universitas ini.</DialogDescription>

						<div className="flex flex-col gap-1.5 pt-1">
							<div className="flex items-baseline justify-between gap-2">
								<Typography variant="caption" tabularNums>
									Langkah {stepIndex + 1} dari {STEPS.length}
								</Typography>
								<Typography weight="medium" variant="caption">
									{STEPS[stepIndex]?.label}
								</Typography>
							</div>
							<StepperList>
								{STEPS.map((item) => (
									<StepperItem
										key={item.value}
										value={item.value}
										disabled={item.value === "details" && !selectedProgram}
									>
										<StepperTrigger>
											<StepperIndicator />
										</StepperTrigger>
										<StepperTitle className="sr-only">{item.label}</StepperTitle>
									</StepperItem>
								))}
							</StepperList>
						</div>
					</DialogHeader>

					<StepperPanel value="select" className="flex min-h-0 flex-1 flex-col">
						<DialogBody className="overflow-hidden">
							<Tabs
								value={activeTab}
								onValueChange={(value) => setActiveTab(value === "create" ? "create" : "search")}
								className="flex min-h-0 flex-1 flex-col"
							>
								<TabsList className="shrink-0">
									<TabsTrigger value="search">Cari program</TabsTrigger>
									<TabsTrigger value="create">Buat baru</TabsTrigger>
								</TabsList>
								<TabsContent value="search" className="flex min-h-0 flex-1 flex-col">
									<SearchProgramTab onProgramSelect={handleProgramSelect} />
								</TabsContent>
								<TabsContent value="create" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
									<CreateProgramTab onProgramCreate={handleProgramSelect} />
								</TabsContent>
							</Tabs>
						</DialogBody>
					</StepperPanel>

					<StepperPanel value="details" className="flex min-h-0 flex-1 flex-col">
						{selectedProgram && (
							<ProgramDetailsStep
								universityId={universityId}
								programId={selectedProgram.id}
								onSuccess={handleSuccess}
								onBack={handleBack}
								summary={
									<div className="bg-muted/50 rounded-lg border px-3 py-2">
										<Typography truncate weight="medium" variant="body">
											{selectedProgram.name}
										</Typography>
										<Typography variant="caption">Program studi terpilih</Typography>
									</div>
								}
							/>
						)}
					</StepperPanel>
				</Stepper>
			</DialogContent>
		</Dialog>
	);
}
