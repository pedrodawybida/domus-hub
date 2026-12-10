"use client";

import { useState } from "react";
import { getFolders, createFolder, addPropertyToFolder } from "../actions";

type FolderOption = { id: string; name: string; _count?: { properties: number } };

export default function SaveToFolderButton({ propertyId }: { propertyId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [folders, setFolders] = useState<FolderOption[]>([]);
  const [newFolderName, setNewFolderName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [message, setMessage] = useState("");

  const loadFolders = async () => {
    setIsLoading(true);
    setMessage("");
    try {
      const res = await getFolders();
      if (res.success) setFolders(res.folders);
      else setMessage("Não foi possível carregar as pastas. Tente novamente.");
    } catch {
      setMessage("Não foi possível carregar as pastas. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    setLoadingAction(true);
    try {
      const resFolder = await createFolder(newFolderName.trim());
      if (resFolder.success && resFolder.folder) {
        const resAdd = await addPropertyToFolder(resFolder.folder.id, propertyId);
        if (resAdd.success) {
          setMessage("Imóvel salvo na nova pasta.");
          setNewFolderName("");
          setTimeout(() => setIsOpen(false), 1500);
        } else {
          setMessage(resAdd.error || "Não foi possível salvar o imóvel.");
        }
      } else {
        setMessage(resFolder.error || "Não foi possível criar a pasta.");
      }
    } catch {
      setMessage("Não foi possível criar a pasta. Tente novamente.");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleAddToFolder = async (folderId: string) => {
    setLoadingAction(true);
    try {
      const resAdd = await addPropertyToFolder(folderId, propertyId);
      if (resAdd.success) {
        setMessage("Imóvel salvo na pasta.");
        setTimeout(() => setIsOpen(false), 1500);
      } else {
        setMessage(resAdd.error || "Não foi possível salvar o imóvel.");
      }
    } catch {
      setMessage("Não foi possível salvar o imóvel. Tente novamente.");
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(true);
          void loadFolders();
        }}
        className="bookmark-btn"
        title="Salvar na pasta"
        aria-label="Salvar imóvel em uma pasta"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
        </svg>
      </button>

      {isOpen && (
        <div className="modal-overlay" onClick={(e) => {
          e.stopPropagation();
          setIsOpen(false);
        }}>
          <section className="modal-content glass-panel" role="dialog" aria-modal="true" aria-labelledby="save-property-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 id="save-property-title">Salvar imóvel</h3>
              <button onClick={() => setIsOpen(false)} className="close-btn" aria-label="Fechar">&times;</button>
            </div>

            {message && (
              <div className="modal-message" role="status" aria-live="polite">{message}</div>
            )}

            <div className="folders-list">
              {isLoading ? (
                <p style={{ textAlign: 'center', padding: '1rem' }}>Carregando...</p>
              ) : folders.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>Nenhuma pasta criada ainda.</p>
              ) : (
                folders.map(folder => (
                  <button
                    key={folder.id}
                    className="folder-item-btn"
                    onClick={() => handleAddToFolder(folder.id)}
                    disabled={loadingAction}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                    </svg>
                    {folder.name}
                  </button>
                ))
              )}
            </div>

            <div className="create-folder-section">
              <form onSubmit={handleCreateAndAdd}>
                  <label className="sr-only" htmlFor={`new-folder-${propertyId}`}>Nome da nova pasta</label>
                  <input
                  id={`new-folder-${propertyId}`}
                  type="text"
                  placeholder="Nome da nova pasta..."
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="modal-input"
                  disabled={loadingAction}
                />
                <button type="submit" className="modal-submit-btn" disabled={!newFolderName.trim() || loadingAction}>
                  Criar e Salvar
                </button>
              </form>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
