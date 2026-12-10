"use client";

import { useState } from "react";
import { updatePropertyTemp } from "../actions";

interface PropertyData {
  id: string;
  title: string;
  price?: number | null;
  area?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  parkingSpaces?: number | null;
  city?: string | null;
  neighborhood?: string | null;
  description?: string | null;
}

export default function EditPropertyModal({
  property,
  onClose,
}: {
  property: PropertyData;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(property.title || "");
  const [price, setPrice] = useState(property.price?.toString() || "");
  const [area, setArea] = useState(property.area?.toString() || "");
  const [bedrooms, setBedrooms] = useState(property.bedrooms?.toString() || "");
  const [bathrooms, setBathrooms] = useState(property.bathrooms?.toString() || "");
  const [parkingSpaces, setParkingSpaces] = useState(property.parkingSpaces?.toString() || "");
  const [city, setCity] = useState(property.city || "");
  const [neighborhood, setNeighborhood] = useState(property.neighborhood || "");
  const [description, setDescription] = useState(property.description || "");

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage("");

    const updatedData: Record<string, unknown> = {
      title,
      price: price !== "" ? parseFloat(price) : null,
      area: area !== "" ? parseFloat(area) : null,
      bedrooms: bedrooms !== "" ? parseInt(bedrooms) : null,
      bathrooms: bathrooms !== "" ? parseInt(bathrooms) : null,
      parkingSpaces: parkingSpaces !== "" ? parseInt(parkingSpaces) : null,
      city,
      neighborhood,
      description,
    };

    const res = await updatePropertyTemp(property.id, updatedData);
    setIsLoading(false);

    if (res.success) {
      setMessage("Imóvel editado na memória!");
      setTimeout(() => {
        onClose();
      }, 800);
    } else {
      setMessage(res.error || "Erro ao atualizar imóvel.");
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
        aria-labelledby="edit-property-title"
        style={{ maxWidth: "600px", width: "90%", maxHeight: "85vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 id="edit-property-title">Editar imóvel (modo temporário)</h3>
          <button onClick={onClose} className="close-btn" aria-label="Fechar">
            &times;
          </button>
        </div>

        <div
          style={{
            background: "rgba(255, 193, 7, 0.12)",
            border: "1px solid rgba(255, 193, 7, 0.3)",
            borderRadius: "8px",
            padding: "0.8rem 1rem",
            marginBottom: "1.2rem",
            fontSize: "0.85rem",
            color: "#ffc107",
          }}
        >
          💡 <strong>Atenção:</strong> As edições feitas aqui duram apenas enquanto o servidor estiver ligado. O banco de dados Supabase <u>jamais</u> é modificado.
        </div>

        {message && <div className="modal-message" role="status" aria-live="polite">{message}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label htmlFor="temp-property-title">
              Título do Imóvel
            </label>
            <input
              id="temp-property-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="modal-input"
              required
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label htmlFor="temp-property-price">
                Preço (R$)
              </label>
              <input
                id="temp-property-price"
                type="number"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="modal-input"
                placeholder="Ex: 450000"
              />
            </div>
            <div>
              <label htmlFor="temp-property-area">
                Área (m²)
              </label>
              <input
                id="temp-property-area"
                type="number"
                step="any"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="modal-input"
                placeholder="Ex: 110"
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
            <div>
              <label htmlFor="temp-property-bedrooms">
                Quartos
              </label>
              <input
                id="temp-property-bedrooms"
                type="number"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="modal-input"
              />
            </div>
            <div>
              <label htmlFor="temp-property-bathrooms">
                Banheiros
              </label>
              <input
                id="temp-property-bathrooms"
                type="number"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="modal-input"
              />
            </div>
            <div>
              <label htmlFor="temp-property-parking">
                Vagas
              </label>
              <input
                id="temp-property-parking"
                type="number"
                value={parkingSpaces}
                onChange={(e) => setParkingSpaces(e.target.value)}
                className="modal-input"
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div>
              <label htmlFor="temp-property-city">
                Cidade
              </label>
              <input
                id="temp-property-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="modal-input"
              />
            </div>
            <div>
              <label htmlFor="temp-property-neighborhood">
                Bairro
              </label>
              <input
                id="temp-property-neighborhood"
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="modal-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="temp-property-description">
              Descrição
            </label>
            <textarea
              id="temp-property-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="modal-input"
              style={{ width: "100%", resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.8rem", marginTop: "1rem" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "0.7rem 1.2rem",
                borderRadius: "var(--radius)",
                border: "1px solid var(--surface-border)",
                background: "transparent",
                color: "var(--text-muted)",
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="modal-submit-btn"
              disabled={isLoading}
              style={{ padding: "0.7rem 1.4rem" }}
            >
              {isLoading ? "Salvando..." : "Salvar na Memória"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
