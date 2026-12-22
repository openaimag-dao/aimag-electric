"use client";

import { useEffect } from "react";

import { reloadOnceForStaleChunk } from "@/lib/reload-on-stale-chunk";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // A tab left open across a deploy: reload once instead of showing this page.
    reloadOnceForStaleChunk(error);
  }, [error]);

  return (
    <html lang="ru">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          margin: 0,
          background: "#0e1622",
          color: "#f3f5f8",
        }}
      >
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ color: "#ffb300", fontWeight: 600, margin: 0 }}>500</p>
          <h1 style={{ fontSize: "1.75rem", margin: "0.5rem 0" }}>Не удалось загрузить страницу</h1>
          <p style={{ color: "#9ba7b4", maxWidth: 420 }}>
            Страница не загрузилась. Обычно помогает перезагрузка — если нет, позвоните или напишите
            нам.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: "1.5rem",
              background: "#ffb300",
              color: "#0e1622",
              border: "none",
              padding: "0.7rem 1.4rem",
              borderRadius: 8,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Перезагрузить
          </button>
        </div>
      </body>
    </html>
  );
}
