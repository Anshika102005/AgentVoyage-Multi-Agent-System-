import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface MarkdownViewProps {
  content: string;
  theme?: "light" | "dark";
  className?: string;
}

export function MarkdownView({
  content,
  theme = "light",
  className,
}: MarkdownViewProps) {
  return (
    <div
      className={cn(
        theme === "dark" ? "prose-ai" : "prose-travel",
        className
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
