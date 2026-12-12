import { isValidElement, useState } from "react";

import ReactMarkdown from "react-markdown";

import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import {
    Prism as SyntaxHighlighter
} from "react-syntax-highlighter";

import {
    vscDarkPlus
} from "react-syntax-highlighter/dist/esm/styles/prism";

import MermaidDiagram from "./MermaidDiagram";
import ImageGallery from "./ImageGallery";

import "katex/dist/katex.min.css";
import "./AIResponse.css";

interface AIResponseProps {
    content: string;
}

interface CodeBlockProps {
    code: string;
    language: string;
}

interface MarkdownCodeProps {
    className?: string;
    children?: React.ReactNode;
}

function CodeBlock({
    code,
    language,
}: CodeBlockProps) {

    const [copied, setCopied] = useState(false);

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    }

    return (

        <div className="ai-code-block">

            <div className="ai-visual-header">

                <span>
                    {language || "Code"}
                </span>

                <button
                    type="button"
                    onClick={copyCode}
                >
                    {copied ? "Copied" : "Copy code"}
                </button>

            </div>

            <SyntaxHighlighter

                language={language || "text"}

                style={vscDarkPlus}

                showLineNumbers

                wrapLongLines

                customStyle={{
                    margin: 0,
                    padding: "18px",
                    background: "#0b1320",
                    fontSize: "13px",
                    lineHeight: "1.7",
                }}

            >
                {code}
            </SyntaxHighlighter>

        </div>
    );
}

export default function AIResponse({
    content,
}: AIResponseProps) {

    return (

        <div className="ai-response">

            <ReactMarkdown

                skipHtml

                remarkPlugins={[
                    remarkGfm,
                    remarkMath,
                ]}

                rehypePlugins={[
                    rehypeKatex,
                ]}

                components={{

                    pre({ children }) {

                        if (
                            !isValidElement<MarkdownCodeProps>(
                                children
                            )
                        ) {
                            return <pre>{children}</pre>;
                        }

                        const className =
                            children.props.className || "";

                        const match =
                            /language-([\w-]+)/.exec(className);

                        const language = match?.[1] || "";

                        const code = String(
                            children.props.children || ""
                        ).replace(/\n$/, "");

                        if (language === "mermaid") {

                            return (
                                <MermaidDiagram code={code} />
                            );
                        }

                        if (language === "image-search") {

                            return (
                                <ImageGallery
                                    query={code.trim()}
                                />
                            );
                        }

                        return (
                            <CodeBlock
                                code={code}
                                language={language}
                            />
                        );
                    },

                    code({ children, className }) {

                        return (

                            <code
                                className={
                                    className || "ai-inline-code"
                                }
                            >
                                {children}
                            </code>

                        );
                    },

                    table({ children }) {

                        return (

                            <div className="ai-table-wrapper">

                                <table>
                                    {children}
                                </table>

                            </div>
                        );
                    },

                    a({ href, children }) {

                        return (

                            <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {children}
                            </a>

                        );
                    },

                    img({ alt }) {

                        return (

                            <span className="ai-image-notice">
                                {alt || "External image omitted"}
                            </span>

                        );
                    },

                }}

            >
                {content}
            </ReactMarkdown>

        </div>
    );
}