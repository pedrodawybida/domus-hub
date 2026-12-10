"use client";

import { useState } from "react";
import PropertyCard from "../../components/PropertyCard";
import { reorderFolderProperties } from "../../actions";
import Link from "next/link";
import type { Property } from "@prisma/client";

type FolderProperty = Property & { isTempEdited?: boolean };

interface FolderPropertiesListProps {
  folderId: string;
  initialProperties: FolderProperty[];
}

export default function FolderPropertiesList({
  folderId,
  initialProperties,
}: FolderPropertiesListProps) {
  const [items, setItems] = useState<FolderProperty[]>(initialProperties);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const handleDragStart = (e: React.DragEvent, index: number) => {
    const target = e.target as HTMLElement;
    if (target.closest("button") && !target.closest(".drag-handle-badge")) {
      e.preventDefault();
      return;
    }
    if (target.closest("a")) {
      e.preventDefault();
      return;
    }

    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    // Nenhuma ação necessária
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const previousItems = items;
    const updated = [...items];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, moved);

    setItems(updated);
    setDraggedIndex(null);
    setDragOverIndex(null);

    setSaveStatus("saving");
    const propertyIds = updated.map((item) => item.id);
    try {
      const res = await reorderFolderProperties(folderId, propertyIds);
      if (res.success) {
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2500);
        return;
      }
      setItems(previousItems);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch {
      setItems(previousItems);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  if (items.length === 0) {
    return (
      <div
        style={{
          textAlign: "center",
          padding: "4rem",
          background: "var(--surface)",
          borderRadius: "var(--radius)",
          border: "1px dashed var(--surface-border)",
        }}
      >
        <h2 style={{ color: "var(--primary)", marginBottom: "1rem" }}>Pasta Vazia</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "2rem" }}>
          Nenhum imóvel foi salvo nesta pasta ainda.
        </p>
        <Link
          href="/"
          style={{
            padding: "0.8rem 1.5rem",
            background: "var(--primary)",
            color: "white",
            borderRadius: "var(--radius)",
            fontWeight: "600",
            display: "inline-block",
          }}
        >
          Buscar Imóveis
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Barra de dica e status de ordenação */}
      <div className="drag-status">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            color: "var(--text-muted)",
            fontSize: "0.9rem",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
            style={{ opacity: 0.7, flexShrink: 0 }}
          >
            <circle cx="8" cy="4" r="2" />
            <circle cx="16" cy="4" r="2" />
            <circle cx="8" cy="12" r="2" />
            <circle cx="16" cy="12" r="2" />
            <circle cx="8" cy="20" r="2" />
            <circle cx="16" cy="20" r="2" />
          </svg>
          <span>
            <strong>Organize sua pasta:</strong> Arraste e solte os cards para definir a ordem dos imóveis.
          </span>
        </div>

        <div>
          {saveStatus === "saving" && (
            <span role="status" aria-live="polite">
              💾 Salvando ordem...
            </span>
          )}
          {saveStatus === "saved" && (
            <span role="status" aria-live="polite">
              ✓ Nova ordem salva!
            </span>
          )}
          {saveStatus === "error" && (
            <span role="status" aria-live="assertive" data-state="error">
              Erro ao salvar ordem
            </span>
          )}
        </div>
      </div>

      {/* Grid de cards reordenáveis */}
      <div className="folders-grid">
        {items.map((prop, index) => {
          const isDragging = draggedIndex === index;
          const isDragOver = dragOverIndex === index && draggedIndex !== index;

          return (
            <div
              key={prop.id}
              draggable={true}
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={`drag-item-wrapper ${isDragging ? "is-dragging" : ""} ${isDragOver ? "drag-over" : ""}`}
            >
              {/* Badge de numeração e alça de arraste */}
              <div
                className="drag-handle-badge"
                title="Segure e arraste para reordenar"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="8" cy="4" r="2" />
                  <circle cx="16" cy="4" r="2" />
                  <circle cx="8" cy="12" r="2" />
                  <circle cx="16" cy="12" r="2" />
                  <circle cx="8" cy="20" r="2" />
                  <circle cx="16" cy="20" r="2" />
                </svg>
                <span>#{index + 1}</span>
              </div>

              <PropertyCard prop={prop} folderId={folderId} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
