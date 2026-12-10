"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { deleteFolder, duplicateFolder } from "../actions";
import EditFolderModal from "../components/EditFolderModal";

interface FolderCardProps {
  folder: {
    id: string;
    name: string;
    clientName?: string | null;
    createdAt: string | Date;
    _count?: {
      properties: number;
    };
  };
}

export default function FolderCard({ folder }: FolderCardProps) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleCardClick = () => {
    router.push(`/folders/${folder.id}`);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (
      confirm(
        `Tem certeza que deseja excluir a pasta "${folder.name}"?\nEssa ação não poderá ser desfeita.`
      )
    ) {
      setIsDeleting(true);
      try {
        const res = await deleteFolder(folder.id);
        if (!res.success) setFeedback(res.error || "Não foi possível excluir a pasta.");
      } catch {
        setFeedback("Não foi possível excluir a pasta. Tente novamente.");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleDuplicate = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDuplicating(true);
    try {
      const res = await duplicateFolder(folder.id);
      if (!res.success) setFeedback(res.error || "Não foi possível duplicar a pasta.");
      else setFeedback("Pasta duplicada.");
    } catch {
      setFeedback("Não foi possível duplicar a pasta. Tente novamente.");
    } finally {
      setIsDuplicating(false);
    }
  };

  return (
    <>
      <div className="folder-card-wrapper" style={{ height: "100%" }}>
        <div
          className="glass-panel folder-card"
          onClick={handleCardClick}
          style={{
            padding: "1.75rem",
            cursor: "pointer",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            borderRadius: "var(--radius)",
            transition: "all 0.2s",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "0.75rem",
            }}
          >
            <h2
              style={{
                color: "var(--primary)",
                fontSize: "1.4rem",
                margin: 0,
                wordBreak: "break-word",
                paddingRight: "0.5rem",
              }}
            >
              <Link className="folder-card-title" href={`/folders/${folder.id}`} onClick={(event) => event.stopPropagation()}>{folder.name}</Link>
            </h2>
            <span
              style={{
                background: "var(--surface-border)",
                padding: "0.2rem 0.65rem",
                borderRadius: "1rem",
                fontSize: "0.85rem",
                color: "var(--primary)",
                fontWeight: "bold",
                flexShrink: 0,
              }}
            >
              {folder._count?.properties ?? 0}{" "}
              {folder._count?.properties === 1 ? "imóvel" : "imóveis"}
            </span>
          </div>

          {feedback && <p className="folder-status" role="status" aria-live="polite">{feedback}</p>}

          {folder.clientName && (
            <p
              style={{
                color: "var(--text-muted)",
                marginBottom: "1rem",
                fontSize: "0.95rem",
              }}
            >
              📍 {folder.clientName}
            </p>
          )}

          <div
            style={{
              marginTop: "auto",
              paddingTop: "1.2rem",
              borderTop: "1px solid var(--surface-border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
              Criada em {new Date(folder.createdAt).toLocaleDateString("pt-BR")}
            </span>

            <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
              {/* Editar Nome */}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsEditOpen(true);
                }}
                className="folder-action-btn"
                title="Editar nome da pasta"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>

              {/* Duplicar Pasta */}
              <button
                type="button"
                onClick={handleDuplicate}
                disabled={isDuplicating}
                className="folder-action-btn"
                title="Duplicar pasta"
              >
                {isDuplicating ? (
                  <span style={{ fontSize: "11px" }}>...</span>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                )}
              </button>

              {/* Excluir Pasta */}
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="folder-action-btn delete-btn"
                title="Excluir pasta"
              >
                {isDeleting ? (
                  <span style={{ fontSize: "11px" }}>...</span>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {isEditOpen && (
        <EditFolderModal
          folder={folder}
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
        />
      )}
    </>
  );
}
