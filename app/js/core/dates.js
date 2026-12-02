// Datas locais em AAAA-MM-DD (o progresso é por dia do aparelho, não UTC).
export const dayStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return dayStr(d); };
export const yesterday = (from = new Date()) => addDays(-1, from);
