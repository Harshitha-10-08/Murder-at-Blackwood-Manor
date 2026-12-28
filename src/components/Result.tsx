import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, ChevronDown, Clock3, Fingerprint, RotateCcw, ShieldCheck, ShieldX } from 'lucide-react';
import { formatTime, Game } from '../game/engine';

export function Result({ game, onReplay, onHome }: { game: Game; onReplay: () => void; onHome: () => void }) {
  const [showReveal, setShowReveal] = useState(false);
  const reveal = game.reveal;
  if (!reveal) return null;
  const won = game.status === 'won';
  const expired = game.status === 'expired';
  return (
    <motion.main className="result-page site-container" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
      <div className={`result-heading ${won ? 'success' : 'failure'}`}>{won ? <ShieldCheck size={33} strokeWidth={1.2} /> : <ShieldX size={33} strokeWidth={1.2} />}<p className="eyebrow">CASE CLOSED <span className="label-divider">/</span> {won ? 'JUSTICE SERVED' : expired ? 'TIME EXPIRED' : 'THE KILLER ESCAPED'}</p><h1>{won ? 'The truth comes to light.' : expired ? 'The trail has gone cold.' : 'A story you should not have believed.'}</h1><p>{won ? 'The lies unravel. The evidence speaks. Blackwood Manor can finally rest.' : expired ? 'Five minutes slipped away. By the time help arrived, the murderer was gone.' : `You accused ${game.accusation?.name}. While an innocent person was detained, the real murderer slipped into the night.`}</p></div>
      <div className="culprit-reveal"><img src={reveal.culprit.image} alt={`The culprit: ${reveal.culprit.fullName}`} /><div><p className="eyebrow">{won ? 'THE CULPRIT CONFESSES' : 'THE TRUTH BEHIND THE CRIME'}</p><h2>{reveal.culprit.fullName}</h2><p className="culprit-role">{reveal.culprit.role}</p><blockquote>{reveal.confession}</blockquote><p className="culprit-motive">{reveal.motive}</p></div></div>
      <div className="result-stats"><div><Fingerprint size={18} /><span>CASE SCORE</span><strong>{game.score.toLocaleString()}</strong></div><div><Clock3 size={18} /><span>TIME TAKEN</span><strong>{formatTime(300 - game.remainingSeconds)}</strong></div><div><BookOpen size={18} /><span>EVIDENCE FOUND</span><strong>{game.clues.length}<small> / 5</small></strong></div></div>
      {won && <p className="score-explanation">500 for the evidence + {game.remainingSeconds * 2} time bonus + {game.player.statements.length * 10} for your interviews</p>}
      <button className="reveal-toggle" onClick={() => setShowReveal(!showReveal)} aria-expanded={showReveal}><span><BookOpen size={17} />Read the complete case reveal</span><ChevronDown size={17} className={showReveal ? 'rotated' : ''} /></button>
      {showReveal && <motion.div className="full-reveal" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}><p>The murder happened shortly before ten. {reveal.culprit.name} took foxglove from the garden, prepared a poisoned brandy, and entered through the study's garden door. The claim that the door stayed locked was a lie.</p>{game.rooms.map((room, index) => <div key={room.profile.id}><span>0{index + 1}</span><div><h3>{room.clue.data.title}</h3><p>{room.clue.inspect()}</p></div>{game.player.hasClue(room.profile.id) && <Check size={15} />}</div>)}</motion.div>}
      <div className="result-actions"><button className="button button-primary" onClick={onReplay}><RotateCcw size={16} />Investigate a new case<ArrowRight size={16} /></button><button className="button button-ghost" onClick={onHome}>Back to the manor</button></div>
      <p className="replay-note">The next case has a different culprit. Trust nothing you think you know.</p>
    </motion.main>
  );
}