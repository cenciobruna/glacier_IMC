import { MeasurementRecord, UserProfile } from "./types";

export function calculateIMC(weight: number, heightCm: number): number {
  const heightM = heightCm / 100;
  if (heightM <= 0) return 0;
  return parseFloat((weight / (heightM * heightM)).toFixed(1));
}

export function getIMCCategory(imc: number): "Abaixo do peso" | "Saudável" | "Sobrepeso" | "Obesidade" {
  if (imc < 18.5) return "Abaixo do peso";
  if (imc < 25.0) return "Saudável";
  if (imc < 30.0) return "Sobrepeso";
  return "Obesidade";
}

export function formatDateBr(dateString: string): string {
  try {
    const parts = dateString.split("-");
    if (parts.length !== 3) return dateString;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    
    const date = new Date(year, month, day);
    const months = [
      "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
      "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    ];
    return `${day} ${months[month]}, ${year}`;
  } catch (e) {
    return dateString;
  }
}

export function sortRecordsChronologically(records: MeasurementRecord[]): MeasurementRecord[] {
  return [...records].sort((a, b) => {
    const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (dateDiff !== 0) return dateDiff;
    // If dates are identical, use createdAt timestamp to sort chronologically (oldest first)
    const timeA = a.createdAt || 0;
    const timeB = b.createdAt || 0;
    return timeA - timeB;
  });
}

export function calculateTrends(records: MeasurementRecord[]): MeasurementRecord[] {
  const sorted = sortRecordsChronologically(records);
  const recordsWithTrend: MeasurementRecord[] = [];
  
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (i === 0) {
      recordsWithTrend.push({ ...current, trend: "stable" });
    } else {
      const prev = sorted[i - 1];
      let trend: "up" | "down" | "stable" = "stable";
      if (current.weight > prev.weight) {
        trend = "up";
      } else if (current.weight < prev.weight) {
        trend = "down";
      }
      recordsWithTrend.push({ ...current, trend });
    }
  }
  
  // Return sorted descending (newest first)
  return recordsWithTrend.reverse();
}

export const DEFAULT_PROFILE: UserProfile = {
  name: "Carolina Silva",
  email: "carolina.silva@exemplo.com",
  height: 183,
  targetWeight: 75.0,
};

export const DEFAULT_RECORDS: MeasurementRecord[] = [
  {
    id: "r1",
    date: "2023-10-24",
    weight: 78.5,
    height: 183,
    imc: 23.4,
    category: "Saudável",
    trend: "down",
  },
  {
    id: "r2",
    date: "2023-10-10",
    weight: 79.2,
    height: 183,
    imc: 23.7,
    category: "Saudável",
    trend: "down",
  },
  {
    id: "r3",
    date: "2023-09-28",
    weight: 80.1,
    height: 183,
    imc: 23.9,
    category: "Saudável",
    trend: "up",
  },
  {
    id: "r4",
    date: "2023-09-15",
    weight: 79.8,
    height: 183,
    imc: 23.8,
    category: "Saudável",
    trend: "down",
  },
  {
    id: "r5",
    date: "2023-08-30",
    weight: 81.2,
    height: 183,
    imc: 24.3,
    category: "Saudável",
    trend: "down",
  },
  {
    id: "r6",
    date: "2023-07-15",
    weight: 82.5,
    height: 183,
    imc: 24.6,
    category: "Saudável",
    trend: "stable",
  }
];
