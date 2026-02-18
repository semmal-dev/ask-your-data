import * as React from "react"

import { cn } from "@/lib/utils"

// Since we haven't installed radix or cva, let's make a simpler button for now
// or assume we will install them. The prompt said "npm install axios zod".
// I should stick to standard Tailwind without extra dependencies unless I install them.
// Let's make a simple consistent button without CVA/Radix for MVP to avoid dependency hell if I can't install things easily.

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "destructive";
  size?: "default" | "sm" | "lg";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"

    const variants = {
      default: "bg-primary text-primary-foreground hover:bg-primary/90 bg-indigo-600 text-white hover:bg-indigo-700",
      outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground border-gray-200 hover:bg-gray-100",
      ghost: "hover:bg-accent hover:text-accent-foreground hover:bg-gray-100",
      destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 bg-red-600 text-white hover:bg-red-700",
    }

    const sizes = {
      default: "h-10 px-4 py-2",
      sm: "h-9 rounded-md px-3",
      lg: "h-11 rounded-md px-8",
    }

    const simpleClass = `${baseStyles} ${variants[variant]} ${sizes[size]} ${className || ""}`

    return (
      <button
        className={simpleClass}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button }
