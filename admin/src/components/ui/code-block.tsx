import * as React from "react"
import { Check, Copy } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "./button"

interface CodeBlockProps {
  children: string
  language?: string
  title?: string
  className?: string
  showCopy?: boolean
}

const CodeBlock = React.forwardRef<HTMLDivElement, CodeBlockProps>(
  ({ children, language, title, className, showCopy = true }, ref) => {
    const [copied, setCopied] = React.useState(false)

    const handleCopy = async () => {
      await navigator.clipboard.writeText(children)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }

    return (
      <div ref={ref} className={cn("relative rounded-lg border bg-muted/50", className)}>
        {(title || language || showCopy) && (
          <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/30">
            <div className="flex items-center gap-2">
              {title && (
                <span className="text-sm font-medium">{title}</span>
              )}
              {language && (
                <span className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded">
                  {language}
                </span>
              )}
            </div>
            {showCopy && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-green-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
            )}
          </div>
        )}
        <pre className="p-4 overflow-x-auto text-sm">
          <code className="font-mono">{children}</code>
        </pre>
      </div>
    )
  }
)
CodeBlock.displayName = "CodeBlock"

export { CodeBlock }
