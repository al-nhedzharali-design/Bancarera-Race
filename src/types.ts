export interface Boat {
  id: string;
  name: string;
  icon: string;
  speed: number;
  color: string;
  odds: number;
}

export interface Race {
  id: string;
  name: string;
  venue: string;
  startTime: Date;
  status: 'open' | 'live' | 'finished';
  boats: Boat[];
}

export interface Bet {
  id: string;
  raceId: string;
  raceName: string;
  boatName: string;
  boatId: string;
  stake: number;
  odds: number;
  status: 'pending' | 'won' | 'lost';
  payout?: number;
  timestamp: Date;
}

export interface Prediction {
  id: string;
  raceId: string;
  raceName: string;
  boatId: string;
  boatName: string;
  predictedAt: Date;
  status: 'pending' | 'correct' | 'incorrect';
}

export type View = 'home' | 'races' | 'history' | 'wallet';

export interface SortConfig {
  key: 'raceName' | 'timestamp' | 'stake' | 'status';
  direction: 'asc' | 'desc';
}
