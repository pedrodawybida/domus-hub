"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Falha ao carregar a página:", error);
  }, [error]);

  return (
    <main className="app-page">
      <section className="ui-empty" role="alert">
        <h1>Não foi possível carregar esta página</h1>
        <p>Confira sua conexão e tente novamente. Se o problema continuar, o banco de dados pode estar indisponível.</p>
        <button className="ui-button" type="button" onClick={reset}>Tentar novamente</button>
      </section>
    </main>
  );
}
