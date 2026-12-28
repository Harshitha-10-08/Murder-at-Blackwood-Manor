import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import { SUSPECTS } from '../game/data';
import type { SuspectId } from '../game/data';

export const PLAY_STEPS = [
  { title: 'Search the manor', description: 'Explore five rooms. Look a little closer. The smallest detail could change everything.' },
  { title: 'Question everyone', description: 'Listen to their stories, test their alibis, and remember: the killer is lying.' },
  { title: 'Connect the clues', description: 'Collect all five pieces of evidence. Your clue diary keeps every discovery safe.' },
  { title: 'Make your accusation', description: 'Choose your suspect before time runs out. You only get one chance.' },
];

interface HomeProps {
  hasCase: boolean;
  onStart: () => void;
  onHelp: () => void;
  onSuspect: (id: SuspectId) => void;
}

export function Home({ hasCase, onStart, onHelp, onSuspect }: HomeProps) {
  return (
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-art" />
        <div className="hero-shade" />
        <div className="hero-mist" aria-hidden="true" />
        <div className="site-container hero-content">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }}>
            <p className="eyebrow hero-eyebrow"><span /> A FIVE-MINUTE MURDER MYSTERY</p>
            <h1 id="hero-title">Murder at<span>Blackwood Manor</span></h1>
            <p className="hero-description">Five suspects. A house full of secrets.<br />One chance to uncover the truth.</p>
            <div className="hero-actions">
              <button className="button button-primary" onClick={onStart}>{hasCase ? 'Resume investigation' : 'Begin investigation'}<ArrowRight size={17} /></button>
              <button className="button button-ghost" onClick={onHelp}><Play size={14} />How to play</button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="suspects-section site-container" id="suspects" aria-labelledby="suspects-title">
        <div className="section-heading">
          <div><p className="eyebrow">FAMILIAR FACES. HIDDEN MOTIVES.</p><h2 id="suspects-title">Meet the suspects.</h2></div>
          <p>They all have a story.<br />One of them has something to hide.</p>
        </div>
        <div className="suspects-grid">
          {SUSPECTS.map((suspect, index) => (
            <motion.button className="suspect-preview" key={suspect.id} onClick={() => onSuspect(suspect.id)} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.5, delay: index * 0.06 }} aria-label={`Read the dossier of ${suspect.name}, ${suspect.role.toLowerCase()}`}>
              <div className="portrait-wrap"><img src={suspect.image} alt={`${suspect.name}, ${suspect.role.toLowerCase()}, at Blackwood Manor`} loading="lazy" /><span className="dossier-link">View dossier<ArrowUpRight size={16} /></span></div>
              <div className="suspect-name-row"><h3>{suspect.name}</h3><ArrowUpRight size={16} /></div>
              <p className="suspect-role">{suspect.role}</p>
              <p className="suspect-description">{suspect.description}</p>
            </motion.button>
          ))}
        </div>
        <p className="suspect-afterword">In this house, innocence is only a good story.</p>
      </section>

      <section className="how-section" id="how-to-play">
        <div className="site-container">
          <div className="section-heading"><div><p className="eyebrow">TRUST THE EVIDENCE. QUESTION EVERYTHING.</p><h2>A little time. A lot to uncover.</h2></div><p>Your five minutes begin<br />when you take the case.</p></div>
          <ol className="play-steps">{PLAY_STEPS.map((step, index) => <li key={step.title}><span className="step-number">0{index + 1}</span><h3>{step.title}</h3><p>{step.description}</p></li>)}</ol>
          <div className="how-bottom"><p>A different culprit. A new trail of evidence. Every time.</p><button className="text-button" onClick={onStart}>{hasCase ? 'Return to your case' : 'The manor is waiting'}<ArrowRight size={17} /></button></div>
        </div>
      </section>
    </main>
  );
}