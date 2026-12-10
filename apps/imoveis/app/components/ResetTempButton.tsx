"use client";

import { useState } from "react";
import { resetAllTempProperties } from "../actions";

export default function ResetTempButton() {
  const [isLoading, setIsLoading] = useState(false);

  const handleReset = async () => {
    if (confirm("Deseja realmente descartar todas as edições temporárias da memória RAM e voltar aos dados originais do banco?")) {
      setIsLoading(true);
      await resetAllTempProperties();
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleReset}
      disabled={isLoading}
      style={{
        background: "rgba(239, 68, 68, 0.15)",
        border: "1px solid rgba(239, 68, 68, 0.4)",
        color: "#f87171",
        padding: "0.5rem 1rem",
        borderRadius: "var(--radius)",
        fontSize: "0.85rem",
        fontWeight: 600,
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        transition: "all 0.2s",
      }}
      title="Restaura todos os imóveis para os valores originais salvos no Supabase"
    >
      <span>↺</span>
      {isLoading ? "Restaurando..." : "Restaurar Dados Originais"}
    </button>
  );
}
