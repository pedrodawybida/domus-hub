"use client";

import { useState } from "react";
import { removePropertyFromFolder } from "../actions";

export default function RemovePropertyButton({ folderId, propertyId }: { folderId: string, propertyId: string }) {
  const [isRemoving, setIsRemoving] = useState(false);

  const handleRemove = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (confirm("Tem certeza que deseja remover este imóvel da pasta?")) {
      setIsRemoving(true);
      await removePropertyFromFolder(folderId, propertyId);
      setIsRemoving(false);
    }
  };

  return (
    <button
      onClick={handleRemove}
      disabled={isRemoving}
      style={{
        background: 'rgba(255, 59, 48, 0.9)',
        color: 'white',
        border: 'none',
        borderRadius: '50%',
        width: '36px',
        height: '36px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: isRemoving ? 'not-allowed' : 'pointer',
        boxShadow: '0 4px 10px rgba(255, 59, 48, 0.3)',
        transition: 'transform 0.2s',
        opacity: isRemoving ? 0.5 : 1,
        flexShrink: 0
      }}
      title="Remover da pasta"
      onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.1)')}
      onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
  );
}
