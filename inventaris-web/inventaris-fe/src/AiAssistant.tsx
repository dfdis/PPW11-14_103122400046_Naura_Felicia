import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";
import type { AiAnalyzeResponse } from "./types";

function AiAssistant() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AiAnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runAnalysis(customQuestion?: string) {
    setError("");
    setLoading(true);
    try {
      const res = await api.analyzeInventory(customQuestion);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghubungi AI");
    } finally {
      setLoading(false);
    }
  }

  function handleAsk(e: FormEvent) {
    e.preventDefault();
    void runAnalysis(question.trim() || undefined);
  }

  return (
    <section className="card">
      <div className="topbar">
        <h2>Asisten AI Inventaris</h2>
        <button
          type="button"
          className="ai-button"
          disabled={loading}
          onClick={() => {
            setQuestion("");
            void runAnalysis();
          }}
        >
          {loading ? "Menganalisis..." : "Analisis Stok Otomatis"}
        </button>
      </div>

      <p className="muted">
        Didukung Groq API (OpenAI-compatible). AI membaca data kategori &amp;
        produk langsung dari database untuk memberi rekomendasi restock.
      </p>

      <form className="row" onSubmit={handleAsk}>
        <input
          placeholder="Tanya AI, mis. Produk apa yang paling mendesak di-restock?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Memproses..." : "Tanya AI"}
        </button>
      </form>

      {error && (
        <div className="error" role="alert" style={{ marginTop: 12 }}>
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            ×
          </button>
        </div>
      )}

      {result && (
        <div>
          <div className="ai-summary">
            <span className="ai-pill">
              Kategori: {result.summary.totalCategories}
            </span>
            <span className="ai-pill">
              Produk: {result.summary.totalProducts}
            </span>
            <span
              className={
                result.summary.lowStockCount > 0
                  ? "ai-pill ai-pill-warn"
                  : "ai-pill"
              }
            >
              Stok Menipis: {result.summary.lowStockCount}
            </span>
            <span className="ai-pill">Model: {result.model}</span>
          </div>
          <div className="ai-answer">{result.answer}</div>
        </div>
      )}
    </section>
  );
}

export default AiAssistant;
