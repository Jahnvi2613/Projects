import { useEffect, useId, useState } from "react";
import mermaid from "mermaid";

mermaid.initialize({
    startOnLoad: false,
    theme: "dark",
    securityLevel: "strict",
    suppressErrorRendering: true,

    flowchart: {
        htmlLabels: false,
        curve: "basis",
        useMaxWidth: true,
    },

    themeVariables: {
        primaryColor: "#163649",
        primaryTextColor: "#edf5ff",
        primaryBorderColor: "#22d3ee",
        lineColor: "#91a5bf",
        secondaryColor: "#134e4a",
        tertiaryColor: "#162337",
        background: "#0c1524",
        fontFamily: "Inter, sans-serif",
    },
});

interface MermaidDiagramProps {
    code: string;
}

let renderCounter = 0;

export default function MermaidDiagram({
    code,
}: MermaidDiagramProps) {

    const uniqueId = useId();

    const [svg, setSvg] = useState("");
    const [error, setError] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        let active = true;

        setSvg("");
        setError(false);

        async function renderDiagram() {
            try {
                const cleanCode = code.trim();

                if (!cleanCode || cleanCode.length > 15000) {
                    throw new Error("Invalid diagram");
                }

                if (
                    /%%\s*\{|^\s*---|<[^>]+>|\bclick\s+/im
                        .test(cleanCode)
                ) {
                    throw new Error("Unsupported diagram syntax");
                }

                const id =
                    "synapse-diagram-" +
                    uniqueId.replace(/[^a-zA-Z0-9]/g, "") +
                    "-" +
                    ++renderCounter;

                const result = await mermaid.render(
                    id,
                    cleanCode
                );

                if (active) {
                    setSvg(result.svg);
                }

            } catch {
                if (active) {
                    setError(true);
                }
            }
        }

        void renderDiagram();

        return () => {
            active = false;
        };

    }, [code, uniqueId]);

    async function copyDiagram() {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    }

    return (
        <div
            className={
                expanded
                    ? "ai-diagram ai-diagram-expanded"
                    : "ai-diagram"
            }
        >
            <div className="ai-visual-header">

                <span>Visual Explanation</span>

                <div className="ai-visual-actions">

                    <button
                        type="button"
                        onClick={copyDiagram}
                    >
                        {copied ? "Copied" : "Copy"}
                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            setExpanded((previous) => !previous)
                        }
                    >
                        {expanded ? "Collapse" : "Expand"}
                    </button>

                </div>

            </div>

            {error ? (

                <div className="ai-diagram-error">
                    <p>
                        This diagram could not be rendered.
                    </p>

                    <pre>{code}</pre>
                </div>

            ) : svg ? (

                <div
                    className="ai-diagram-body"
                    dangerouslySetInnerHTML={{
                        __html: svg,
                    }}
                />

            ) : (

                <div className="ai-visual-loading">
                    Generating visual explanation...
                </div>

            )}

        </div>
    );
}