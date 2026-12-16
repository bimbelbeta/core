import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";
import { HOME_PAGE_CONTENT } from "./data";

export function FAQ() {
	const midPoint = Math.ceil(HOME_PAGE_CONTENT.faq.length / 2);

	return (
		<Container render={<section id="faq" />} className="max-w-6xl scroll-mt-20">
			<Typography variant="display" as="h2" className="mb-2 text-center" data-reveal>
				Paling <span className="text-secondary-700 font-semibold">Sering</span> Ditanyakan
			</Typography>
			<Accordion collapsible>
				<div data-reveal="2" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:gap-6">
					<div className="space-y-4 xl:space-y-6">
						{HOME_PAGE_CONTENT.faq.slice(0, midPoint).map((item) => (
							<AccordionItem key={item.id} value={item.id.toString()}>
								<AccordionTrigger className="group">
									<span className="lg:text-base">{item.question}</span>
								</AccordionTrigger>
								<AccordionContent>{item.answer}</AccordionContent>
							</AccordionItem>
						))}
					</div>
					<div className="space-y-4 xl:space-y-6">
						{HOME_PAGE_CONTENT.faq.slice(midPoint).map((item) => (
							<AccordionItem key={item.id} value={item.id.toString()}>
								<AccordionTrigger className="group">
									<span className="lg:text-base">{item.question}</span>
								</AccordionTrigger>
								<AccordionContent>{item.answer}</AccordionContent>
							</AccordionItem>
						))}
					</div>
				</div>
			</Accordion>
		</Container>
	);
}
