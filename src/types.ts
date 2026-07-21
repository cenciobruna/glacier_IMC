export interface UserProfile {
  name: string;
  email: string;
  height: number; // in cm
  targetWeight: number; // in kg
}

export interface MeasurementRecord {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number; // in kg
  height: number; // in cm
  imc: number;
  category: "Abaixo do peso" | "Saudável" | "Sobrepeso" | "Obesidade";
  trend: "up" | "down" | "stable";
  createdAt?: number; // Unix timestamp for sorting same-day records
}

export type ActiveTab = "painel" | "add" | "historico" | "perfil";
export type AuthScreen = "login" | "register";
