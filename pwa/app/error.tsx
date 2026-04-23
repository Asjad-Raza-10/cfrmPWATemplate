"use client";

export default function DashboardErrorPage({
    error,
    reset,
}: {
    error: Error;
    reset: () => void;
}) {
    return (
        <div className="error-page" style={{ padding: "2rem", textAlign: "center" }}>
            <h1>Something went wrong</h1>
            <p>We ran into an issue while loading this page.</p>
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
                Reload page
            </button>
        </div>
    );
}
