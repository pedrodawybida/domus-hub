const globalForTempStore = globalThis as unknown as {
  tempPropertyOverrides: Map<string, Record<string, unknown>> | undefined;
};

const overrides =
  globalForTempStore.tempPropertyOverrides ??
  new Map<string, Record<string, unknown>>();

if (process.env.NODE_ENV !== 'production') {
  globalForTempStore.tempPropertyOverrides = overrides;
}

export function setTempOverride(id: string, data: Record<string, unknown>) {
  const existing = overrides.get(id) || {};
  overrides.set(id, { ...existing, ...data });
}

export function getTempOverride(id: string): Record<string, unknown> | null {
  return overrides.get(id) || null;
}

export function getAllTempOverrides(): Record<string, Record<string, unknown>> {
  const obj: Record<string, Record<string, unknown>> = {};
  for (const [id, val] of overrides.entries()) {
    obj[id] = val;
  }
  return obj;
}

export function hasTempOverrides() {
  return overrides.size > 0;
}

export function clearTempOverrides() {
  overrides.clear();
}

export function applyTempOverrides<T extends object>(items: T[]): Array<T & { isTempEdited?: true }>;
export function applyTempOverrides<T extends object>(item: T): T & { isTempEdited?: true };
export function applyTempOverrides<T extends object>(item: T | T[]): (T & { isTempEdited?: true }) | Array<T & { isTempEdited?: true }> {
  return Array.isArray(item) ? item.map(applySingle) : applySingle(item);
}

function applySingle<T extends object>(prop: T): T & { isTempEdited?: true } {
  const id = (prop as { id?: string } | null)?.id;
  if (!id) return prop;
  const override = overrides.get(id);
  if (!override) return prop;

  return {
    ...prop,
    ...override,
    isTempEdited: true,
  } as T & { isTempEdited: true };
}
