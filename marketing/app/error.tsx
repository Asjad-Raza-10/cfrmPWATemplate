"use client";

export default function MarketingErrorPage({
    error,
    reset,
}: {
    error: Error;
    reset: () => void;
}) {
    return (
        <div className="error-page" style={{ padding: "2rem", textAlign: "center" }}>
            <h1>Something went wrong</h1>
            <p>We hit an issue while loading the page.</p>
            <pre style={{ color: "#c00", whiteSpace: "pre-wrap", marginTop: "1rem" }}>
                {error.message}
            </pre>
            <button
                style={{
                    marginTop: "1.5rem",
                    padding: "0.75rem 1.5rem",
                    background: "#0070f3",
                    color: "white",
                    border: "none",
                    borderRadius: "0.5rem",
                    cursor: "pointer",
                }}
                onClick={() => reset()}
            >
                Try again
            </button>
        </div>
    );
}
