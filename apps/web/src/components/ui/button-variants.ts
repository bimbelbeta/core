import { cva } from "class-variance-authority";

export const buttonVariants = cva(
	"focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 inline-flex shrink-0 cursor-(--cursor-interactive) items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-97 disabled:pointer-events-none disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					"bg-primary hover:bg-primary/90 disabled:bg-card disabled:text-muted-foreground disabled:border-border text-white disabled:border",
				secondary: "border-border text-foreground hover:bg-muted bg-white disabled:opacity-50",
				tertiary: "text-foreground hover:bg-muted disabled:text-muted-foreground/60 bg-transparent",
				warning: "bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50",
				"warning-outline":
					"text-foreground border-2 border-yellow-300 bg-white hover:bg-yellow-100/60 disabled:opacity-50",
				destructive:
					"bg-destructive hover:bg-destructive/80 disabled:bg-destructive/15 disabled:text-destructive/75 text-white",
				outline: "border-border bg-card text-foreground hover:bg-muted border disabled:opacity-50",
				"outline-primary":
					"border-primary-600 text-foreground border bg-transparent hover:bg-transparent disabled:opacity-50",
				"outline-secondary":
					"border-secondary-700 text-secondary-700 hover:bg-secondary-100 border bg-white font-normal shadow-xs disabled:opacity-50",
				"outline-subtle":
					"bg-primary-100 text-primary-800 hover:bg-primary-200 border border-transparent disabled:opacity-50",
				brand: "bg-secondary-700 hover:bg-secondary-800 text-white shadow-xs disabled:opacity-50",
				auth: "bg-secondary-700 hover:bg-secondary-800 focus-visible:ring-primary-600 text-white disabled:opacity-50",
				input:
					"border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 data-[empty=true]:text-muted-foreground h-9 w-full min-w-0 justify-start rounded-md border bg-white px-3 py-1 text-left font-normal hover:bg-white focus-visible:ring-[3px] active:scale-100 disabled:opacity-50",
				ghost: "hover:bg-muted disabled:text-muted-foreground/60 disabled:bg-transparent",
				"ghost-muted": "text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50",
				"ghost-destructive": "text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50",
				link: "text-primary underline-offset-4 hover:underline disabled:opacity-50",
				white: "text-foreground bg-white hover:bg-white/90 disabled:opacity-50",
				lightBlue:
					"bg-primary-300 hover:bg-primary-300 disabled:bg-primary-300/25 disabled:text-primary-500 text-white",
			},
			size: {
				default: "h-10 px-4 py-2.5",
				xs: "h-8 px-2 py-1 text-[0.8125rem]",
				sm: "h-9 px-3.5 py-2",
				lg: "h-11 rounded-sm px-4.5 py-2.5",
				xl: "h-12 rounded-md px-6 py-4",
				"2xl": "h-[60px] px-7 py-4 text-base",
				icon: "size-9",
				"icon-md": "size-10",
				"icon-xs": "size-8",
				"icon-lg": "size-11",
				"icon-xl": "size-12",
				none: "",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);
