/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  History, 
  Wallet, 
  Play, 
  ChevronRight, 
  Ship, 
  Zap, 
  TrendingUp, 
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { View, Race, Boat, Bet, Prediction, SortConfig } from './types';
import { BOATS, generateOdds } from './constants';
import { ArrowUpDown } from 'lucide-react';

export default function App() {
  // --- State ---
  const [currentView, setCurrentView] = useState<View>('home');
  const [balance, setBalance] = useState(1000);
  const [bets, setBets] = useState<Bet[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'timestamp', direction: 'desc' });
  const [ageVerified, setAgeVerified] = useState(() => localStorage.getItem('age_verified') === 'true');
  const [activeRace, setActiveRace] = useState<Race | null>(null);
  const [isRacing, setIsRacing] = useState(false);
  const [betSlip, setBetSlip] = useState<{ boatId: string, odds: number, boatName: string } | null>(null);
  const [stake, setStake] = useState(100);
  const [toasts, setToasts] = useState<{ id: number, msg: string, type: 'success' | 'error' }[]>([]);
  const [boatPositions, setBoatPositions] = useState<number[]>([]);

  // --- Initial Data ---
  const races = useMemo<Race[]>(() => [
    {
      id: 'r1',
      name: "Lingayen Sprint",
      venue: "Pangasinan",
      startTime: new Date(),
      status: 'open',
      boats: BOATS.map(b => ({ ...b, odds: generateOdds() })) as Boat[]
    },
    {
      id: 'r2',
      name: "Samar Cup",
      venue: "Catbalogan",
      startTime: new Date(Date.now() + 600000),
      status: 'open',
      boats: BOATS.map(b => ({ ...b, odds: generateOdds() })) as Boat[]
    }
  ], []);

  useEffect(() => {
    if (!activeRace) setActiveRace(races[0]);
  }, [races, activeRace]);

  // --- Calculations ---
  const predictionAccuracy = useMemo(() => {
    const finished = predictions.filter(p => p.status !== 'pending');
    if (finished.length === 0) return 0;
    const correct = finished.filter(p => p.status === 'correct').length;
    return (correct / finished.length) * 100;
  }, [predictions]);

  const sortedBets = useMemo(() => {
    const sortableBets = [...bets];
    sortableBets.sort((a, b) => {
      let comparison = 0;
      if (sortConfig.key === 'timestamp') {
        comparison = a.timestamp.getTime() - b.timestamp.getTime();
      } else if (sortConfig.key === 'stake') {
        comparison = a.stake - b.stake;
      } else if (sortConfig.key === 'raceName') {
        comparison = a.raceName.localeCompare(b.raceName);
      } else if (sortConfig.key === 'status') {
        comparison = a.status.localeCompare(b.status);
      }
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
    return sortableBets;
  }, [bets, sortConfig]);

  // --- Helpers ---
  const handleSort = (key: SortConfig['key']) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const showToast = (msg: string, type: 'success' | 'error') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  const handlePlaceBet = () => {
    if (!betSlip || !activeRace) return;
    if (stake > balance) {
      showToast("Insufficient Balance!", "error");
      return;
    }

    const newBet: Bet = {
      id: Math.random().toString(36).substr(2, 9),
      raceId: activeRace.id,
      raceName: activeRace.name,
      boatName: betSlip.boatName,
      boatId: betSlip.boatId,
      stake: stake,
      odds: betSlip.odds,
      status: 'pending',
      timestamp: new Date()
    };

    setBalance(prev => prev - stake);
    setBets(prev => [newBet, ...prev]);
    setBetSlip(null);
    showToast("Bet Placed Successfully!", "success");
  };

  const handlePredict = (boatId: string, boatName: string) => {
    if (!activeRace || isRacing) return;
    
    // Check if prediction already exists for this race
    if (predictions.some(p => p.raceId === activeRace.id && p.status === 'pending')) {
      showToast("Already predicted for this race!", "error");
      return;
    }

    const newPrediction: Prediction = {
      id: Math.random().toString(36).substr(2, 9),
      raceId: activeRace.id,
      raceName: activeRace.name,
      boatId,
      boatName,
      predictedAt: new Date(),
      status: 'pending'
    };

    setPredictions(prev => [newPrediction, ...prev]);
    showToast(`Predicted ${boatName} to win!`, "success");
  };

  const startRace = () => {
    if (isRacing) return;
    setIsRacing(true);
    setBoatPositions(new Array(BOATS.length).fill(0));

    const duration = 5000;
    const start = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);

      setBoatPositions(prev => prev.map((pos, i) => {
        if (pos >= 90) return pos;
        const randomBoost = Math.random() * 2;
        return Math.min(pos + (BOATS[i].speed * 2) + randomBoost, 100);
      }));

      if (progress >= 1) {
        clearInterval(interval);
      }
    }, 50);
  };

  // Check for winner
  useEffect(() => {
    const winnerIndex = boatPositions.findIndex(pos => pos >= 95);
    if (winnerIndex !== -1 && isRacing) {
      setIsRacing(false);
      const winner = BOATS[winnerIndex];
      
      // Update Bets
      setBets(prev => prev.map(bet => {
        if (bet.status === 'pending' && bet.raceId === (activeRace?.id || '')) {
          const isWin = bet.boatId === winner.id;
          if (isWin) {
            const payout = bet.stake * bet.odds;
            setBalance(b => b + payout);
            showToast(`YOU WON ₱${payout.toFixed(2)}!`, "success");
            return { ...bet, status: 'won', payout };
          }
          return { ...bet, status: 'lost' };
        }
        return bet;
      }));

      // Update Predictions
      setPredictions(prev => prev.map(p => {
        if (p.status === 'pending' && p.raceId === (activeRace?.id || '')) {
          const isCorrect = p.boatId === winner.id;
          return { ...p, status: isCorrect ? 'correct' : 'incorrect' };
        }
        return p;
      }));

      setTimeout(() => {
        alert(`RACE FINISHED! Winner: ${winner.name}`);
        setBoatPositions(new Array(BOATS.length).fill(0));
      }, 500);
    }
  }, [boatPositions, isRacing, activeRace]);

  if (!ageVerified) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center p-6 z-[9999]">
        <div className="glass-panel p-8 max-w-md w-full text-center border-accent-gold/50 border-2">
          <h1 className="font-display text-6xl text-accent-gold mb-4">21+ ONLY</h1>
          <p className="text-gray-400 mb-8 italic">
            "Sa BancareraBet, panalo ang may kontrol."
            <br />
            This is a simulation platform for entertainment purposes only.
          </p>
          <button 
            onClick={() => { setAgeVerified(true); localStorage.setItem('age_verified', 'true'); }}
            className="w-full bg-accent-gold hover:brightness-110 active:scale-95 transition-all text-black font-condensed font-bold text-xl py-4 rounded"
          >
            I AM 21+ ENTER ARENA
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-bg-deep text-slate-200 overflow-hidden font-sans">
      {/* --- Header --- */}
      <header className="flex items-center justify-between px-8 py-4 bg-bg-header border-b border-cyan-900/50 shrink-0">
        <div className="flex items-center gap-8">
          <div className="text-2xl font-black tracking-tighter text-white cursor-pointer" onClick={() => setCurrentView('home')}>
            BANCA<span className="text-accent-cyan">RERA</span>
          </div>
          <nav className="hidden md:flex gap-6 text-sm font-bold uppercase tracking-widest">
            {[
              { id: 'home' as View, label: 'Lobby' },
              { id: 'races' as View, label: 'Live Races' },
              { id: 'history' as View, label: 'History' },
              { id: 'wallet' as View, label: 'Rankings' },
            ].map(item => (
              <button 
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`pb-1 transition-all ${currentView === item.id ? 'text-accent-cyan border-b-2 border-accent-cyan' : 'text-slate-400 hover:text-white'}`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-slate-900 border border-slate-700 px-4 py-1.5 rounded flex flex-col items-end hidden sm:flex">
            <span className="text-[10px] text-slate-500 font-bold uppercase leading-none mb-1">Balance</span>
            <span className="text-lg font-mono text-accent-cyan leading-none">₱{balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <button 
            onClick={() => setCurrentView('wallet')}
            className="bg-accent-cyan hover:bg-cyan-400 text-black font-black px-6 py-3 rounded text-sm uppercase tracking-tighter transition-all active:scale-95 shadow-[0_0_20px_rgba(34,211,238,0.2)]"
          >
            Deposit
          </button>
        </div>
      </header>

      {/* --- Live Ticker --- */}
      <div className="bg-black/40 border-b border-cyan-900/30 py-2 px-8 flex gap-12 text-[11px] font-bold uppercase text-slate-400 overflow-hidden whitespace-nowrap shrink-0">
        <div className="ticker-scroll flex gap-20">
          <span>⚡ <span className="text-white">Flash Result:</span> Manila Sprint winner: <span className="text-accent-cyan">Agos ng Dagat (8.50)</span></span>
          <span>🔥 <span className="text-white">Trending:</span> <span className="text-accent-cyan">Kidlat Alon</span> on 3-race win streak</span>
          <span>📢 <span className="text-white">System:</span> Instant GCash withdrawals active</span>
          <span>🏆 <span className="text-white">Major Event:</span> Coron Championship starts in 1h 22m</span>
        </div>
      </div>

      {/* --- Main Dashboard Grid --- */}
      <main className="flex-1 geometric-grid overflow-hidden">
        <AnimatePresence mode="wait">
          {currentView === 'home' ? (
            <motion.div 
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="col-span-12 panel-bg flex flex-col items-center justify-center space-y-8 p-12 text-center"
            >
               <div className="space-y-4 max-w-4xl">
                  <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-none">
                    THE OCEAN'S <span className="text-accent-cyan uppercase">ELITE</span> ARENA
                  </h1>
                  <p className="text-slate-400 text-xl font-bold uppercase tracking-[0.2em]">
                    High-Frequency Pro Boat Racing & Instant Settlements
                  </p>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-5xl">
                  {races.map(race => (
                    <div 
                      key={race.id} 
                      onClick={() => setCurrentView('races')}
                      className="bg-bg-header/50 border border-slate-800 p-8 flex justify-between items-center group cursor-pointer hover:border-accent-cyan/50 transition-all"
                    >
                      <div className="flex items-center gap-6">
                        <div className="w-12 h-12 bg-accent-cyan/10 flex items-center justify-center border border-accent-cyan/20">
                          <Ship className="text-accent-cyan" size={24} />
                        </div>
                        <div className="text-left">
                          <h3 className="font-bold text-2xl uppercase tracking-tight">{race.name}</h3>
                          <p className="text-xs text-accent-cyan font-mono uppercase">{race.venue} • {race.id === 'r1' ? 'LIVE' : 'UPCOMING'}</p>
                        </div>
                      </div>
                      <ChevronRight className="text-slate-700 group-hover:text-accent-cyan transition-transform group-hover:translate-x-1" />
                    </div>
                  ))}
               </div>
            </motion.div>
          ) : currentView === 'races' ? (
            <>
              {/* --- Visualization Section --- */}
              <section className="col-span-12 lg:col-span-8 flex flex-col gap-px h-full overflow-hidden">
                <div className="flex-1 panel-bg p-6 relative flex flex-col">
                  {/* Header Info */}
                  <div className="flex justify-between items-center mb-6 shrink-0">
                    <div>
                      <h2 className="text-2xl font-bold uppercase tracking-tight">{activeRace?.name}</h2>
                      <p className="text-xs text-accent-cyan font-mono">RACE ID: #99281-B • {isRacing ? 'LIVE SIMULATION' : 'OPEN FOR BETS'}</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="text-right">
                        <span className="block text-[10px] text-slate-500 uppercase font-bold">Distance</span>
                        <span className="text-sm font-bold">1,200m</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] text-slate-500 uppercase font-bold">Weather</span>
                        <span className="text-sm font-bold text-accent-cyan">Calm Waters</span>
                      </div>
                    </div>
                  </div>

                  {/* Racing Track Area */}
                  <div className="flex-1 relative border-y border-slate-800 bg-gradient-to-r from-blue-900/10 to-transparent flex flex-col min-h-[300px]">
                    <div className="absolute right-20 top-0 bottom-0 w-1 bg-accent-cyan/20 border-l border-dashed border-accent-cyan z-0"></div>
                    
                    {BOATS.map((boat, i) => (
                      <div key={boat.id} className="flex-1 border-b border-slate-800/30 relative flex items-center overflow-hidden">
                        {/* Static ID Indicator */}
                        <div 
                          className="w-12 h-full flex items-center justify-center text-black font-black text-xs shrink-0 z-10"
                          style={{ backgroundColor: boat.color }}
                        >
                          {i + 1}
                        </div>
                        
                        {/* Moving Boat Container */}
                        <motion.div 
                          className="absolute flex items-center gap-4 z-20"
                          style={{ left: `calc(3rem + ${boatPositions[i] || 0}%)` }}
                          animate={{ left: `calc(3rem + ${boatPositions[i] || 0}%)` }}
                          transition={{ type: 'spring', damping: 10, stiffness: 50 }}
                        >
                          <span className="text-2xl filter drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">{boat.icon}</span>
                          <span className="text-xs font-bold whitespace-nowrap bg-black/60 px-2 py-1 border" style={{ borderColor: boat.color, color: boat.color }}>
                            {boat.name}
                          </span>
                        </motion.div>
                      </div>
                    ))}
                  </div>

                  {!isRacing && (
                    <button 
                      onClick={startRace}
                      className="absolute bottom-8 right-8 bg-accent-gold hover:bg-amber-400 text-black px-8 py-3 font-black uppercase tracking-widest text-sm transition-all active:scale-95 shadow-xl shadow-amber-900/20"
                    >
                      Start System Simulation
                    </button>
                  )}
                </div>

                {/* Market Odds Grid */}
                <div className="h-fit panel-bg p-6 shrink-0 border-t border-slate-800">
                  <h3 className="text-xs font-black uppercase text-slate-500 mb-4 tracking-widest flex justify-between items-center">
                    <span>Market: Race Winner</span>
                    {!predictions.some(p => p.raceId === activeRace?.id) && (
                      <span className="text-accent-gold flex items-center gap-1">
                        < Zap size={10} fill="currentColor" /> FREE PREDICTION OPEN
                      </span>
                    )}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {activeRace?.boats.map((boat, i) => (
                      <div key={boat.id} className="space-y-2">
                        <button 
                          onClick={() => setBetSlip({ boatId: boat.id, odds: boat.odds, boatName: boat.name })}
                          className={`w-full bg-slate-900 border p-4 text-left transition-all group ${betSlip?.boatId === boat.id ? 'border-accent-cyan bg-cyan-900/10' : 'border-slate-800 hover:border-accent-cyan'}`}
                        >
                          <span className={`block text-[10px] font-bold uppercase mb-1 ${betSlip?.boatId === boat.id ? 'text-accent-cyan' : 'text-slate-500'}`}>
                            #{i+1} {boat.name}
                          </span>
                          <span className={`text-2xl font-mono ${betSlip?.boatId === boat.id ? 'text-white' : 'text-accent-cyan group-hover:text-white'}`}>
                            {boat.odds.toFixed(2)}
                          </span>
                        </button>
                        <button 
                          disabled={predictions.some(p => p.raceId === activeRace?.id)}
                          onClick={() => handlePredict(boat.id, boat.name)}
                          className="w-full text-[9px] font-black uppercase py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-400 disabled:opacity-30 border border-slate-700/50 transition-colors"
                        >
                          {predictions.some(p => p.raceId === activeRace?.id && p.boatId === boat.id) ? '✓ Predicted' : 'Predict Win'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* --- Sidebar (Bet Slip) --- */}
              <section className="col-span-12 lg:col-span-4 panel-sidebar border-l border-slate-800 flex flex-col">
                <div className="p-6 flex-1 overflow-y-auto">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="font-black uppercase tracking-widest">Bet Slip</h3>
                      <span className="bg-accent-cyan text-black text-[10px] px-2 py-0.5 rounded font-bold">{betSlip ? '1 SELECTION' : 'EMPTY'}</span>
                    </div>

                    {betSlip ? (
                      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                        <div className="bg-slate-800 p-4 rounded border-l-4 border-accent-cyan relative overflow-hidden group">
                           <button onClick={() => setBetSlip(null)} className="absolute top-2 right-2 text-slate-600 hover:text-white transition-colors opacity-0 group-hover:opacity-100"><XCircle size={14} /></button>
                           <div className="flex justify-between items-start mb-1">
                              <span className="font-bold text-lg uppercase tracking-tight">{betSlip.boatName}</span>
                              <span className="text-accent-cyan font-mono font-bold text-xl">{betSlip.odds.toFixed(2)}</span>
                           </div>
                           <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{activeRace?.name} • WINNER MARKET</div>
                           
                           <div className="mt-4 flex items-center justify-between bg-black/40 p-3 rounded border border-white/5">
                              <span className="text-[10px] text-slate-500 uppercase font-black">Stake Amount</span>
                              <div className="flex items-center gap-2">
                                 <span className="text-slate-400 font-mono">₱</span>
                                 <input 
                                  type="number" 
                                  value={stake} 
                                  onChange={(e) => setStake(Number(e.target.value))}
                                  className="bg-transparent text-right font-mono text-white outline-none w-24 text-lg font-bold"
                                 />
                              </div>
                           </div>
                        </div>

                        <div className="space-y-3 pt-6 border-t border-slate-800">
                          <div className="flex justify-between text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                            <span>Total Virtual Stake</span>
                            <span className="text-white">₱{stake.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                            <span>Estimated Return</span>
                            <span className="text-success">₱{(stake * betSlip.odds).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-30">
                        <Trophy size={48} className="text-slate-600" />
                        <p className="text-xs font-bold uppercase tracking-[0.2em] leading-relaxed">
                          Your betting ledger is empty.<br/>Select market odds to proceed.
                        </p>
                      </div>
                    )}
                </div>

                <div className="p-6 border-t border-slate-800 panel-bg shrink-0">
                  <button 
                    disabled={!betSlip}
                    onClick={handlePlaceBet}
                    className="w-full bg-accent-cyan hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-600 py-4 font-black uppercase text-black tracking-widest text-lg transition-all active:scale-[0.98]"
                  >
                    Place Virtual Bet
                  </button>
                  <p className="text-[9px] text-center text-slate-600 mt-4 uppercase font-black tracking-tighter leading-tight">
                    BY PLACING A BET YOU AGREE TO THE GAMING TERMS AND CONDITIONS. PROFESSIONAL SIMULATION FOR ENTERTAINMENT PURPOSES ONLY. 21+
                  </p>
                </div>
              </section>
            </>
          ) : currentView === 'history' ? (
            <motion.div key="history" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-12 panel-bg p-8 overflow-y-auto">
               <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-6 border-b border-slate-800 pb-6">
                <div>
                  <h2 className="text-4xl font-black uppercase tracking-tighter">Transaction History</h2>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Aggregate betting & prediction logs</p>
                </div>
                <div className="flex gap-4">
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded text-center">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Prediction Accuracy</span>
                    <span className="text-2xl font-mono text-accent-cyan">{predictionAccuracy.toFixed(1)}%</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded text-center">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Total Predictions</span>
                    <span className="text-2xl font-mono text-white">{predictions.length}</span>
                  </div>
                </div>
               </div>

               <div className="border border-slate-800 bg-black/20">
                  <table className="w-full text-left">
                    <thead className="bg-slate-900/50 text-[10px] text-slate-500 font-black uppercase tracking-[0.1em]">
                      <tr>
                        <th className="p-4 border-b border-slate-800 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('raceName')}>
                          <div className="flex items-center gap-1">Reference / Race <ArrowUpDown size={10} /></div>
                        </th>
                        <th className="p-4 border-b border-slate-800">Market / Selection</th>
                        <th className="p-4 border-b border-slate-800 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('stake')}>
                          <div className="flex items-center justify-end gap-1">Stake / Return <ArrowUpDown size={10} /></div>
                        </th>
                        <th className="p-4 border-b border-slate-800 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('timestamp')}>
                          <div className="flex items-center justify-end gap-1">Date <ArrowUpDown size={10} /></div>
                        </th>
                        <th className="p-4 border-b border-slate-800 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('status')}>
                          <div className="flex items-center justify-end gap-1">Settlement <ArrowUpDown size={10} /></div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900 overflow-y-auto font-mono text-sm">
                      {sortedBets.length === 0 ? (
                        <tr><td colSpan={5} className="p-20 text-center text-slate-600 uppercase font-bold">No verified data sectors found</td></tr>
                      ) : (
                        sortedBets.map(bet => (
                          <tr key={bet.id} className="hover:bg-white/2">
                            <td className="p-4">
                              <div className="text-white font-bold">{bet.raceName}</div>
                              <div className="text-[10px] uppercase font-bold text-slate-600 tracking-tighter">REF: {bet.id.toUpperCase()}</div>
                            </td>
                            <td className="p-4">
                              <div className="text-accent-cyan">{bet.boatName}</div>
                              <div className="text-xs text-slate-500">@ {bet.odds.toFixed(2)}</div>
                            </td>
                            <td className="p-4 text-right">
                              <div className="text-white">₱{bet.stake.toFixed(2)}</div>
                              <div className="text-xs text-success">{bet.status === 'won' ? `+₱${bet.payout?.toFixed(2)}` : ''}</div>
                            </td>
                            <td className="p-4 text-right">
                              <div className="text-slate-400 text-xs">{bet.timestamp.toLocaleDateString()}</div>
                              <div className="text-slate-600 text-[10px]">{bet.timestamp.toLocaleTimeString()}</div>
                            </td>
                            <td className="p-4 text-right">
                              <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${bet.status === 'won' ? 'bg-success/20 text-success' : bet.status === 'lost' ? 'bg-danger/20 text-danger' : 'bg-accent-gold/20 text-accent-gold animate-pulse'}`}>
                                {bet.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
               </div>
            </motion.div>
          ) : (
            <motion.div key="wallet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-12 panel-bg flex items-center justify-center p-12">
               <div className="bg-bg-header p-12 border border-slate-800 max-w-2xl w-full text-center space-y-8">
                  <div className="w-20 h-20 bg-accent-gold/10 border border-accent-gold/20 flex items-center justify-center mx-auto text-accent-gold">
                    <Wallet size={40} />
                  </div>
                  <h2 className="text-4xl font-black uppercase tracking-tight">Financial Terminal</h2>
                  <div className="bg-black/50 p-8 border border-white/5">
                    <span className="text-xs text-slate-500 uppercase font-bold block mb-1">Available Liquidity</span>
                    <span className="text-5xl font-mono font-bold text-accent-cyan">₱{balance.toLocaleString()}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {[500, 1000, 2500, 5000].map(amt => (
                      <button 
                        key={amt}
                        onClick={() => { setBalance(prev => prev + amt); showToast(`₱${amt} Top-up Successful`, "success"); }}
                        className="bg-slate-900 border border-slate-700 py-6 font-display text-2xl hover:border-accent-gold hover:text-accent-gold transition-all active:scale-95"
                      >
                        + ₱{amt.toLocaleString()}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-600 uppercase font-bold tracking-widest">Instant Node Settlements Active</p>
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* --- Footer Status --- */}
      <footer className="bg-black py-2 px-8 flex justify-between items-center text-[10px] text-slate-500 font-bold uppercase tracking-tighter border-t border-slate-800 shrink-0">
        <div className="flex gap-6">
          <span>Time: {new Date().toLocaleTimeString('en-PH', { hour12: false })} PHT</span>
          <span>Status: <span className="text-success">Operational</span></span>
        </div>
        <div className="hidden sm:flex gap-6">
          <span className="text-slate-400">Provably Fair Verified</span>
          <span>Build v2.1.4-stable</span>
        </div>
      </footer>

      {/* --- Toast Portal --- */}
      <div className="fixed bottom-12 right-8 z-[100] space-y-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div 
              key={toast.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.9 }}
              className={`bg-slate-900 border border-slate-800 px-6 py-4 flex items-center gap-4 min-w-[280px] border-l-4 shadow-2xl pointer-events-auto ${toast.type === 'success' ? 'border-l-success' : 'border-l-danger'}`}
            >
              {toast.type === 'success' ? <CheckCircle2 className="text-success" size={20} /> : <AlertTriangle className="text-danger" size={20} />}
              <span className="font-bold text-sm text-white uppercase tracking-tight">{toast.msg}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-bg-header/90 backdrop-blur-lg border-t border-slate-800 flex justify-around p-3 z-[60]">
        {[
          { id: 'home' as View, icon: <Play size={18}/>, label: 'Lobby' },
          { id: 'races' as View, icon: <Ship size={18}/>, label: 'Races' },
          { id: 'history' as View, icon: <History size={18}/>, label: 'History' },
          { id: 'wallet' as View, icon: <Wallet size={18}/>, label: 'Wallet' },
        ].map(item => (
          <button 
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`flex flex-col items-center gap-1 transition-colors ${currentView === item.id ? 'text-accent-cyan' : 'text-slate-500'}`}
          >
            {item.icon}
            <span className="text-[8px] uppercase font-black">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );

}
