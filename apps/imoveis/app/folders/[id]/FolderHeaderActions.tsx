"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CopyLinkButton from "./CopyLinkButton";
import EditFolderModal from "../../components/EditFolderModal";
import { deleteFolder, duplicateFolder } from "../../actions";

interface FolderHeaderActionsProps {
  folder: {
    id: string;
    name: string;
    clientName?: string | null;
    slug: string;
  };
}

export default function FolderHeaderActions({ folder }: FolderHeaderActionsProps) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleDelete = async () => {
    if (
      confirm(
        `Tem certeza que deseja excluir a pasta "${folder.name}"?\nTodos os imóveis continuarão salvos no sistema, mas esta pasta será removida permanentemente.`
      )
    ) {
      setIsDeleting(true);
      try {
        const res = await deleteFolder(folder.id);
        if (res.success) router.push("/folders");
        else setFeedback(res.error || "Não foi possível excluir a pasta.");
      } catch {
        setFeedback("Não foi possível excluir a pasta. Tente novamente.");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleDuplicate = async () => {
    setIsDuplicating(true);
    try {
      const res = await duplicateFolder(folder.id);
      if (res.success && res.folder) router.push(`/folders/${res.folder.id}`);
      else setFeedback(res.error || "Não foi possível duplicar a pasta.");
    } catch {
      setFeedback("Não foi possível duplicar a pasta. Tente novamente.");
    } finally {
      setIsDuplicating(false);
    }
  };

  return (
    <>
      <div>
        {/* Editar Nome da Pasta */}
        <button
          onClick={() => setIsEditOpen(true)}
          className="folder-header-btn"
          title="Editar nome e dados da pasta"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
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
          Editar Nome
        </button>

        {/* Duplicar Pasta */}
        <button
          onClick={handleDuplicate}
          disabled={isDuplicating}
          className="folder-header-btn"
          title="Criar uma cópia desta pasta"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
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
          {isDuplicating ? "Duplicando..." : "Duplicar"}
        </button>

        {/* Excluir Pasta */}
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="folder-header-btn-danger"
          title="Excluir esta pasta"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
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
          {isDeleting ? "Excluindo..." : "Excluir"}
        </button>

        {/* Compartilhar Link Público */}
        <CopyLinkButton slug={folder.slug} />
      </div>

      {feedback && <p className="folder-status" role="status" aria-live="polite" data-state="error">{feedback}</p>}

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
