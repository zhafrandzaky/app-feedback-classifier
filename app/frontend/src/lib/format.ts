export function formatPercent(probability: number, decimals = 1): string {
  const pct = probability * 100;
  return `${pct.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatPercentWords(probability: number, decimals = 1): string {
  const pct = probability * 100;
  return `${pct.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} persen`;
}

export function formatInteger(value: number): string {
  return value.toLocaleString("id-ID");
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
