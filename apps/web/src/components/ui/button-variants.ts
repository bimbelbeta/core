import { cva } from "class-variance-authority";

export const buttonVariants = cva(
	"focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 inline-flex shrink-0 cursor-(--cursor-interactive) items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-97 disabled:pointer-events-none disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					"bg-primary hover:bg-primary/90 disabled:bg-card disabled:text-muted-foreground disabled:border-border text-white disabled:border",
				secondary: "border-border text-foreground hover:bg-muted bg-white disabled:opacity-50",
				warning: "bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50",
				destructive:
					"bg-destructive hover:bg-destructive/80 disabled:bg-destructive/15 disabled:text-destructive/75 text-white",
				outline: "border-border bg-card text-foreground hover:bg-muted border disabled:opacity-50",
				"outline-primary":
					"border-primary-600 text-foreground border bg-transparent hover:bg-transparent disabled:opacity-50",
				"outline-secondary":
					"border-secondary-700 text-secondary-700 hover:bg-secondary-100 border bg-white font-normal shadow-xs disabled:opacity-50",
				"outline-subtle":
					"bg-primary-100 text-primary-800 hover:bg-primary-200 border border-transparent disabled:opacity-50",
				choice: "border-primary-300 text-primary-800 hover:bg-primary-100 border bg-white disabled:opacity-50",
				ghost: "hover:bg-muted disabled:text-muted-foreground/60 disabled:bg-transparent",
				"ghost-muted": "text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50",
				"ghost-destructive": "text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50",
				link: "text-primary underline-offset-4 hover:underline disabled:opacity-50",
				white: "text-foreground bg-white hover:bg-white/90 disabled:opacity-50",
				floating:
					"border-primary-1000/10 text-secondary-900 hover:border-primary-1000/18 border bg-white/85 shadow-[0_6px_20px_-6px_rgba(13,55,93,0.18),0_1px_3px_rgba(13,55,93,0.08)] backdrop-blur-md hover:bg-white hover:shadow-[0_10px_24px_-6px_rgba(13,55,93,0.22),0_2px_4px_rgba(13,55,93,0.08)] active:translate-y-0 disabled:opacity-50 pointer-fine:hover:-translate-y-0.5",
			},
			size: {
				default: "h-10 px-4 py-2.5",
				xs: "h-8 px-2 py-1 text-[0.8125rem]",
				sm: "h-9 px-3.5 py-2",
				lg: "h-11 px-4.5 py-2.5",
				xl: "h-12 px-6 py-4",
				cta: "h-12 w-40 px-6 py-4 lg:w-51",
				fab: "h-10 rounded-full pr-3.5 pl-3 text-[0.8125rem]",
				icon: "size-9",
				"icon-md": "size-10",
				"icon-xs": "size-8",
				none: "",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);
