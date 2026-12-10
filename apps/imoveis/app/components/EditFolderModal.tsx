"use client";

import { useState } from "react";
import { updateFolder } from "../actions";

interface EditFolderModalProps {
  folder: {
    id: string;
    name: string;
    clientName?: string | null;
  };
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (updatedFolder: { id: string; name: string; clientName: string | null }) => void;
}

export default function EditFolderModal({
  folder,
  isOpen,
  onClose,
  onSuccess,
}: EditFolderModalProps) {
  const [name, setName] = useState(folder.name);
  const [clientName, setClientName] = useState(folder.clientName || "");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setMessage({ text: "O nome da pasta é obrigatório.", isError: true });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    const res = await updateFolder(folder.id, {
      name: name.trim(),
      clientName: clientName.trim(),
    });

    setIsLoading(false);

    if (res.success && res.folder) {
      setMessage({ text: "Pasta atualizada com sucesso!" });
      if (onSuccess) {
        onSuccess(res.folder);
      }
      setTimeout(() => {
        onClose();
      }, 700);
    } else {
      setMessage({ text: res.error || "Erro ao atualizar pasta.", isError: true });
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="modal-content glass-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-folder-title"
        style={{ maxWidth: "450px", width: "90%" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 id="edit-folder-title">Editar pasta</h3>
          <button onClick={onClose} className="close-btn" disabled={isLoading} aria-label="Fechar">
            &times;
          </button>
        </div>

        {message && (
          <div
            className="modal-message"
            role="status"
            aria-live="polite"
            data-error={message.isError || undefined}
            style={{
              backgroundColor: message.isError ? "rgba(255, 59, 48, 0.15)" : undefined,
              color: message.isError ? "#ff3b30" : "var(--primary)",
            }}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label htmlFor="edit-folder-name">
              Nome da Pasta *
            </label>
            <input
              type="text"
              id="edit-folder-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Julio, Investimentos, etc."
              className="modal-input"
              style={{ width: "100%" }}
              disabled={isLoading}
              autoFocus
              required
            />
          </div>

          <div>
            <label htmlFor="edit-folder-client">
              Nome dos Bairros (opcional)
            </label>
            <input
              type="text"
              id="edit-folder-client"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ex: Batel, Água Verde, Centro"
              className="modal-input"
              style={{ width: "100%" }}
              disabled={isLoading}
            />
          </div>

          <div className="modal-footer">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="ui-button ui-button-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="modal-submit-btn"
            >
              {isLoading ? "Salvando..." : "Salvar Alterações"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
