"use client";

import { useState, useMemo, useRef, useEffect } from 'react';
import styles from '../page.module.css';
import { TARGET_LOCATIONS } from '../../scraper/locations';
import { normalizeCityName, resolveCityName, cleanNeighborhoodName } from '../../scraper/city-utils';

const formatName = (str: string) => str.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

// --- Máscara de moeda ---
function formatCurrency(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const num = parseInt(digits, 10);
  return num.toLocaleString('pt-BR');
}

function parseCurrencyToNumber(masked: string): string {
  return masked.replace(/\D/g, '');
}

const locationsMap = TARGET_LOCATIONS.reduce((acc, loc) => {
  const parts = loc.split('+');
  const rawCity = parts[1] ? parts[1].replace(/-/g, ' ') : '';
  if (!rawCity) return acc;
  const cityStr = normalizeCityName(rawCity);
  const formattedNeigh = parts[3] ? formatName(parts[3]) : '';
  const neighborhoodStr = cleanNeighborhoodName(formattedNeigh) || formattedNeigh;
  if (!acc[cityStr]) acc[cityStr] = new Set<string>();
  if (neighborhoodStr) acc[cityStr].add(neighborhoodStr);
  return acc;
}, {} as Record<string, Set<string>>);

const allCities = Object.keys(locationsMap).sort();

const allNeighborhoods = Array.from(
  new Set(Object.values(locationsMap).flatMap(set => Array.from(set)))
).sort();

const TYPE_OPTIONS = [
  { value: 'Casa', label: 'Casa' },
  { value: 'Sobrado', label: 'Sobrado' },
  { value: 'Apartamento', label: 'Apartamento' },
  { value: 'Terreno', label: 'Terreno' },
  { value: 'Comercial', label: 'Comercial' },
];

const ROOM_OPTIONS = [1, 2, 3, 4, 5];
const BATH_OPTIONS = [1, 2, 3];

interface SearchFormProps {
  cityQuery: string;
  neighborhoodsQuery: string[];
  minPriceQuery?: number;
  maxPriceQuery?: number;
  typesQuery: string[];
  minBedroomsQuery?: number;
  minBathroomsQuery?: number;
}

export default function SearchForm({
  cityQuery,
  neighborhoodsQuery,
  minPriceQuery,
  maxPriceQuery,
  typesQuery,
  minBedroomsQuery,
  minBathroomsQuery,
}: SearchFormProps) {
  const hasActiveFilters =
    typesQuery.length > 0 ||
    minPriceQuery !== undefined ||
    maxPriceQuery !== undefined ||
    neighborhoodsQuery.length > 0;

  const [showFilters, setShowFilters] = useState(hasActiveFilters);
  const advancedFiltersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showFilters && advancedFiltersRef.current) {
      setTimeout(() => {
        advancedFiltersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);
    }
  }, [showFilters]);
  const [selectedCity, setSelectedCity] = useState(cityQuery);
  const [selectedTypes, setSelectedTypes] = useState<string[]>(typesQuery);
  const [selectedNeighborhoods, setSelectedNeighborhoods] = useState<string[]>(neighborhoodsQuery);
  const [neighborhoodSearch, setNeighborhoodSearch] = useState('');
  const [minBedrooms, setMinBedrooms] = useState<number | undefined>(minBedroomsQuery);
  const [minBathrooms, setMinBathrooms] = useState<number | undefined>(minBathroomsQuery);
  const [minPriceMasked, setMinPriceMasked] = useState(minPriceQuery ? minPriceQuery.toLocaleString('pt-BR') : '');
  const [maxPriceMasked, setMaxPriceMasked] = useState(maxPriceQuery ? maxPriceQuery.toLocaleString('pt-BR') : '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getNeighborhoodsForCity = (cityName: string) => {
    if (!cityName || !cityName.trim()) return allNeighborhoods;
    const resolved = resolveCityName(cityName);
    if (resolved && locationsMap[resolved]) return Array.from(locationsMap[resolved]).sort();
    if (locationsMap[cityName]) return Array.from(locationsMap[cityName]).sort();
    const normInput = cityName.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const matchedKey = Object.keys(locationsMap).find(k =>
      k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === normInput
    );
    return matchedKey ? Array.from(locationsMap[matchedKey]).sort() : allNeighborhoods;
  };

  const neighborhoodPool = getNeighborhoodsForCity(selectedCity);

  const filteredNeighborhoods = useMemo(() => {
    const search = neighborhoodSearch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (!search) return neighborhoodPool;
    return neighborhoodPool.filter(n => {
      const norm = n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return norm.includes(search);
    });
  }, [neighborhoodPool, neighborhoodSearch]);

  const toggleType = (value: string) => {
    setSelectedTypes(prev => prev.includes(value) ? prev.filter(t => t !== value) : [...prev, value]);
  };

  const toggleNeighborhood = (n: string) => {
    setSelectedNeighborhoods(prev => prev.includes(n) ? prev.filter(x => x !== n) : [...prev, n]);
  };

  const handleCityChange = (newCity: string) => {
    setSelectedCity(newCity);
    // Filtra bairros selecionados que ainda pertencem à nova cidade
    if (newCity.trim()) {
      const available = getNeighborhoodsForCity(newCity);
      setSelectedNeighborhoods(prev => prev.filter(n => available.includes(n)));
    }
  };

  // Conta total de filtros ativos no painel avançado
  const advancedFilterCount =
    selectedTypes.length +
    selectedNeighborhoods.length +
    ((minPriceMasked || maxPriceMasked) ? 1 : 0);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const params = new URLSearchParams();

    const city = (formData.get('city') as string)?.trim();
    if (city) params.set('city', city);

    if (selectedNeighborhoods.length > 0) params.set('neighborhoods', selectedNeighborhoods.join(','));
    if (selectedTypes.length > 0) params.set('types', selectedTypes.join(','));

    const minPriceRaw = parseCurrencyToNumber(minPriceMasked);
    if (minPriceRaw) params.set('minPrice', minPriceRaw);

    const maxPriceRaw = parseCurrencyToNumber(maxPriceMasked);
    if (maxPriceRaw) params.set('maxPrice', maxPriceRaw);

    if (minBedrooms !== undefined) params.set('minBedrooms', String(minBedrooms));
    if (minBathrooms !== undefined) params.set('minBathrooms', String(minBathrooms));

    const query = params.toString();
    window.location.href = query ? `/imoveis/?${query}` : '/imoveis/';
  };

  return (
    <form className={styles.searchFormContainer} onSubmit={handleSubmit}>

      {/* ── Barra de busca principal ── */}
      <div className={styles.searchBox}>
        <input
          type="text"
          name="city"
          list="cities-list"
          defaultValue={cityQuery}
          onChange={(e) => handleCityChange(e.target.value)}
          placeholder="Qual cidade?"
          aria-label="Cidade ou região"
          className={styles.searchInput}
        />
        <datalist id="cities-list">
          {allCities.map(city => (
            <option key={city} value={city} />
          ))}
        </datalist>

        <div className={styles.divider}></div>

        <button
          type="button"
          className={styles.filterToggleButton}
          onClick={() => setShowFilters(!showFilters)}
          aria-expanded={showFilters}
          aria-controls="advanced-search-filters"
        >
          {showFilters ? '− Menos Filtros' : '+ Mais Filtros'}
          {advancedFilterCount > 0 && (
            <span className={styles.filterBadge}>{advancedFilterCount}</span>
          )}
        </button>

        <button type="submit" className={styles.searchButton} disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? 'Buscando…' : 'Buscar'}
        </button>
      </div>

      {/* ── Filtros rápidos: Quartos & Banheiros — SEMPRE VISÍVEIS ── */}
      <div className={styles.quickFiltersRow}>
        <div className={styles.quickFilterGroup}>
          <span className={styles.quickFilterLabel}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>
            </svg>
            Quartos
          </span>
          <div className={styles.roomPills} role="group" aria-label="Mínimo de quartos">
            {ROOM_OPTIONS.map(n => (
              <button
                key={n}
                type="button"
                className={`${styles.roomPill} ${minBedrooms === n ? styles.roomPillActive : ''}`}
                onClick={() => setMinBedrooms(prev => prev === n ? undefined : n)}
                aria-pressed={minBedrooms === n}
              >
                {n}+
              </button>
            ))}
          </div>
        </div>

        <div className={styles.quickFilterColDivider} />

        <div className={styles.quickFilterGroup}>
          <span className={styles.quickFilterLabel}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.683 3 4 3.683 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><line x1="10" y1="5" x2="8" y2="7"/><line x1="2" y1="12" x2="22" y2="12"/>
            </svg>
            Banheiros
          </span>
          <div className={styles.roomPills} role="group" aria-label="Mínimo de banheiros">
            {BATH_OPTIONS.map(n => (
              <button
                key={n}
                type="button"
                className={`${styles.roomPill} ${minBathrooms === n ? styles.roomPillActive : ''}`}
                onClick={() => setMinBathrooms(prev => prev === n ? undefined : n)}
                aria-pressed={minBathrooms === n}
              >
                {n}+
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Painel de filtros avançados (colapsável) ── */}
      <div className={styles.advancedFilters} ref={advancedFiltersRef} id="advanced-search-filters" hidden={!showFilters}>

          {/* ── Tipo de Imóvel ── */}
          <div className={styles.filterRow}>
            <div className={styles.filterSection}>
              <span className={styles.filterLabel}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
                Tipo de Imóvel
              </span>
              <div className={styles.typePills} role="group" aria-label="Tipo de imóvel">
                {TYPE_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`${styles.typePill} ${selectedTypes.includes(opt.value) ? styles.typePillActive : ''}`}
                    onClick={() => toggleType(opt.value)}
                    aria-pressed={selectedTypes.includes(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
                {selectedTypes.length > 0 && (
                  <button
                    type="button"
                    className={styles.typePillClear}
                    onClick={() => setSelectedTypes([])}
                  >
                    ✕ Limpar
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className={styles.filterDivider} />

          {/* ── Bairros (multi-seleção) ── */}
          <div className={styles.filterRow}>
            <div className={styles.filterSection}>
              <span className={styles.filterLabel}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                Bairros
                {selectedNeighborhoods.length > 0 && (
                  <span className={styles.neighborhoodCount}>{selectedNeighborhoods.length} selecionado{selectedNeighborhoods.length > 1 ? 's' : ''}</span>
                )}
              </span>

              {/* Tags dos bairros selecionados */}
              {selectedNeighborhoods.length > 0 && (
                <div className={styles.selectedNeighborhoodTags}>
                  {selectedNeighborhoods.map(n => (
                    <span key={n} className={styles.neighborhoodTag}>
                      {n}
                      <button
                        type="button"
                        className={styles.neighborhoodTagRemove}
                        onClick={() => toggleNeighborhood(n)}
                        aria-label={`Remover ${n}`}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    className={styles.typePillClear}
                    onClick={() => setSelectedNeighborhoods([])}
                  >
                    ✕ Limpar todos
                  </button>
                </div>
              )}

              {/* Input de busca de bairro */}
              <div className={styles.neighborhoodSearchWrapper}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.5 }}>
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  placeholder="Buscar bairro..."
                  value={neighborhoodSearch}
                  onChange={e => setNeighborhoodSearch(e.target.value)}
                  className={styles.neighborhoodSearchInput}
                />
                {neighborhoodSearch && (
                  <button
                    type="button"
                    className={styles.neighborhoodSearchClear}
                    onClick={() => setNeighborhoodSearch('')}
                    aria-label="Limpar busca"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Grid de pills de bairro */}
              <div className={styles.neighborhoodPillsGrid} role="group" aria-label="Bairros">
                {filteredNeighborhoods.length === 0 ? (
                  <span className={styles.neighborhoodEmpty}>Nenhum bairro encontrado para &quot;{neighborhoodSearch}&quot;</span>
                ) : (
                  filteredNeighborhoods.slice(0, 50).map(n => (
                    <button
                      key={n}
                      type="button"
                      className={`${styles.neighborhoodPill} ${selectedNeighborhoods.includes(n) ? styles.neighborhoodPillActive : ''}`}
                      onClick={() => toggleNeighborhood(n)}
                      aria-pressed={selectedNeighborhoods.includes(n)}
                    >
                      {n}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className={styles.filterDivider} />

          {/* ── Faixa de Preço ── */}
          <div className={styles.filterRow}>
            <div className={styles.filterSection}>
              <span className={styles.filterLabel}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
                Faixa de Preço
              </span>
              <div className={styles.priceRangeRow}>
                <div className={styles.currencyInputWrapper}>
                  <span className={styles.currencyPrefix}>R$</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Preço mínimo em reais"
                    value={minPriceMasked}
                    onChange={e => setMinPriceMasked(formatCurrency(e.target.value))}
                    placeholder="Mínimo"
                    className={`${styles.advancedInput} ${styles.currencyInput}`}
                  />
                </div>
                <span className={styles.priceRangeSep}>—</span>
                <div className={styles.currencyInputWrapper}>
                  <span className={styles.currencyPrefix}>R$</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Preço máximo em reais"
                    value={maxPriceMasked}
                    onChange={e => setMaxPriceMasked(formatCurrency(e.target.value))}
                    placeholder="Máximo"
                    className={`${styles.advancedInput} ${styles.currencyInput}`}
                  />
                </div>
              </div>
            </div>
          </div>

      </div>
    </form>
  );
}
