import { Boat } from './types';

export const BOATS: Omit<Boat, 'odds'>[] = [
  { id: '1', name: "Agos ng Dagat", icon: "🚤", speed: 0.9, color: "#06b6d4" }, // cyan-500
  { id: '2', name: "Bagyong Tubig", icon: "🛥️", speed: 0.85, color: "#f43f5e" }, // rose-500
  { id: '3', name: "Kidlat Alon", icon: "⚡", speed: 0.95, color: "#f59e0b" }, // amber-500
  { id: '4', name: "Dagat Reyna", icon: "🌊", speed: 0.88, color: "#10b981" }, // emerald-500
  { id: '5', name: "Lawin Baybay", icon: "🦅", speed: 0.92, color: "#e8edf5" }
];

export const generateOdds = () => Number((2 + Math.random() * 5).toFixed(2));
