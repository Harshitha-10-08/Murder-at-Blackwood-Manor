import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { ArrowRight, BookOpen, Check, CheckCheck, ChevronRight, Clock3, Code2, Download, Fingerprint, Headphones, Menu, Play, Search, ShieldAlert, Volume2, VolumeX, X } from 'lucide-react';
import { Brand, Crest } from './components/Brand';
import { Home, PLAY_STEPS } from './components/Home';
import { Investigation } from './components/Investigation';
import type { GameView } from './components/Investigation';
import { Modal } from './components/Modal';
import { Result } from './components/Result';
import { getRoom, getSuspect, SUSPECTS } from './game/data';
import type { QuestionId, RoomId, SuspectId } from './game/data';
import { Clue, formatTime } from './game/engine';
import type { ClueData } from './game/engine';
import { useAtmosphere } from './hooks/useAtmosphere';
import { useGame } from './hooks/useGame';

type DialogState =
  | { kind: 'help' | 'about' | 'briefing' | 'pause' | 'accusation' }
  | { kind: 'suspect'; id: SuspectId }
  | { kind: 'search'; roomId: RoomId; spot: number; clue: ClueData | null; description: string }
  | null;

const OOP_CONCEPTS = [
  { name: 'Encapsulation', code: 'private Set<RoomId> evidence', text: 'Player and Game protect their internal state. Evidence and time can only change through controlled methods.' },
  { name: 'Inheritance', code: 'Suspect extends Person', text: 'Players and suspects share a Person base class, then add the behaviour their roles need.' },
  { name: 'Polymorphism', code: 'suspect.answer(question)', text: 'The same question calls a truthful or deceptive implementation, depending on which Suspect object receives it.' },
  { name: 'Abstraction', code: 'abstract class Person', text: 'Abstract classes and the Inspectable interface expose useful behaviour without revealing its implementation.' },
  { name: 'Composition', code: 'Game has a Player and Rooms', text: 'The Game owns a Player, five Rooms, their Clues, and five Suspects, bringing the complete investigation together.' },
];

export default function App() {
  const { game, update, start } = useGame();
  const { enabled: soundEnabled, toggle: toggleSound } = useAtmosphere();
  const [caseOpen, setCaseOpen] = useState(false);
  const [view, setView] = useState<GameView>('rooms');
  const [dialog, setDialog] = useState<DialogState>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [name, setName] = useState('');
  const [accused, setAccused] = useState<SuspectId | null>(null);
  const [toast, setToast] = useState('');
  const resumeAfterDialog = useRef(false);
  const playing = Boolean(caseOpen && game && !game.isFinished);
  const hasCase = Boolean(game && !game.isFinished);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (game?.isFinished && caseOpen) {
      setDialog(null);
      resumeAfterDialog.current = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [game?.status, caseOpen]);

  function openDialog(next: Exclude<DialogState, null>) {
    setMenuOpen(false);
    if ((next.kind === 'help' || next.kind === 'about') && playing && game?.status === 'playing') {
      update((current) => current.pause());
      resumeAfterDialog.current = true;
    }
    setDialog(next);
  }

  function closeDialog() {
    if (resumeAfterDialog.current || dialog?.kind === 'pause') update((current) => current.resume());
    resumeAfterDialog.current = false;
    setDialog(null);
  }

  function goHome() {
    if (playing) update((current) => current.pause());
    resumeAfterDialog.current = false;
    setDialog(null);
    setCaseOpen(false);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function begin() {
    if (hasCase) {
      update((current) => current.resume());
      setCaseOpen(true);
      setView('rooms');
      setDialog(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else openDialog({ kind: 'briefing' });
  }

  function startCase() {
    start(name, game?.reveal?.culprit.id);
    setDialog(null);
    setAccused(null);
    setView('rooms');
    setCaseOpen(true);
    setToast('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigate(next: GameView) {
    setView(next);
    setMenuOpen(false);
  }

  function showSuspects() {
    setMenuOpen(false);
    if (playing) setView('suspects');
    else {
      setCaseOpen(false);
      window.setTimeout(() => document.getElementById('suspects')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }
  }

  function searchRoom(roomId: RoomId, spot: number) {
    try {
      const result = update((current) => current.search(roomId, spot));
      if (result === undefined) return;
      openDialog({ kind: 'search', roomId, spot, clue: result instanceof Clue ? result.data : null, description: result instanceof Clue ? result.inspect() : result });
    } catch (error) { setToast(error instanceof Error ? error.message : 'The investigation has ended.'); }
  }

  function questionSuspect(suspect: SuspectId, question: QuestionId) {
    try { update((current) => current.question(suspect, question)); }
    catch (error) { setToast(error instanceof Error ? error.message : 'The investigation has ended.'); }
  }

  function collectClue(roomId: RoomId) {
    try {
      update((current) => current.collect(roomId));
      setDialog(null);
      setToast(game?.clues.length === 5 ? 'All five clues secured. Your final accusation is unlocked.' : 'Evidence collected and added to your clue diary.');
    } catch (error) { setToast(error instanceof Error ? error.message : 'The investigation has ended.'); }
  }

  function submitAccusation() {
    if (!accused) return;
    try { update((current) => current.accuse(accused)); setDialog(null); }
    catch (error) { setToast(error instanceof Error ? error.message : 'Your accusation could not be submitted.'); }
  }

  const preview = dialog?.kind === 'suspect' ? getSuspect(dialog.id) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app-shell ${caseOpen ? 'case-is-open' : ''}`}>
        <header className="site-header"><div className="site-container header-inner"><Brand onClick={goHome} /><nav className={`main-nav ${menuOpen ? 'menu-open' : ''}`} aria-label="Main navigation">
          {playing ? <><button className={view === 'rooms' ? 'active' : ''} onClick={() => navigate('rooms')}>Explore the manor</button><button className={view === 'suspects' ? 'active' : ''} onClick={() => navigate('suspects')}>The suspects</button><button className={view === 'diary' ? 'active' : ''} onClick={() => navigate('diary')}>Clue diary <span className="nav-count">{game?.clues.length}/5</span></button></> : <><button className={!caseOpen ? 'active' : ''} onClick={goHome}>The case</button><button onClick={showSuspects}>The suspects</button><button onClick={() => openDialog({ kind: 'help' })}>How to play</button></>}
        </nav><div className="header-tools">{playing && <button className="header-help" onClick={() => openDialog({ kind: 'help' })} aria-label="How to play"><BookOpen size={17} /></button>}<button className={`sound-toggle ${soundEnabled ? 'sound-enabled' : ''}`} onClick={() => void toggleSound()} aria-pressed={soundEnabled} aria-label={soundEnabled ? 'Turn atmospheric sound off' : 'Turn atmospheric sound on'}>{soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}<span>Sound {soundEnabled ? 'on' : 'off'}</span></button><button className="icon-button menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button></div></div></header>

        {!caseOpen ? <Home hasCase={hasCase} onStart={begin} onHelp={() => openDialog({ kind: 'help' })} onSuspect={(id) => openDialog({ kind: 'suspect', id })} /> : game?.isFinished ? <Result key={`${game.status}-${game.reveal?.culprit.id}`} game={game} onReplay={() => openDialog({ kind: 'briefing' })} onHome={goHome} /> : game ? <Investigation game={game} view={view} setView={setView} onSearch={searchRoom} onQuestion={questionSuspect} onNotes={(text) => update((current) => current.writeNotes(text))} onPause={() => { update((current) => current.pause()); openDialog({ kind: 'pause' }); }} onAccuse={() => { setAccused(null); openDialog({ kind: 'accusation' }); }} /> : null}

        <footer className="site-footer"><div className="site-container footer-inner"><div className="footer-brand"><Crest /><span>A house of secrets.<br />A game of observation.</span></div><p>BLACKWOOD MANOR <span className="footer-dot" /> A FIVE-MINUTE MYSTERY</p><button onClick={() => openDialog({ kind: 'about' })}>Behind the mystery<ArrowRight size={14} /></button></div></footer>

        <AnimatePresence mode="wait">
          {dialog?.kind === 'briefing' && <Modal key="briefing" title="A death in the study." eyebrow="YOUR CASE BRIEFING" onClose={closeDialog} className="briefing-modal"><div className="briefing-picture" /><p className="modal-lead">At a quarter past ten, Lord Blackwood was found dead in his study. His final glass of brandy had been poisoned.</p><p className="modal-copy">The gates are locked. Five members of the household remain. Search their rooms, question their stories, and find the person whose alibi cannot survive the evidence.</p><div className="briefing-rules"><Clock3 size={18} /><p>You have <strong>five minutes</strong>, <strong>five clues</strong>, and <strong>one accusation.</strong></p></div><form onSubmit={(event) => { event.preventDefault(); startCase(); }}><label className="input-label" htmlFor="detective-name">YOUR NAME, DETECTIVE <span>(optional)</span></label><input id="detective-name" autoComplete="off" placeholder="What should we call you?" maxLength={30} value={name} onChange={(event) => setName(event.target.value)} /><button type="submit" className="button button-primary button-full">Take the case<ArrowRight size={17} /></button><p className="form-footnote">The clock starts when you take the case. You can pause at any time.</p></form></Modal>}

          {dialog?.kind === 'help' && <Modal key="help" title="A detective's field guide." eyebrow="HOW TO PLAY" onClose={closeDialog}><p className="modal-lead">Nothing is quite as it seems at Blackwood Manor.</p><ol className="modal-steps">{PLAY_STEPS.map((step, index) => <li key={step.title}><span>0{index + 1}</span><div><h3>{step.title}</h3><p>{step.description}</p></div></li>)}</ol><div className="guide-note"><Headphones size={19} /><p>Set the atmosphere with sound. Take a break with pause. Your progress and notes save on this device.</p></div><p className="help-scoring">A correct verdict earns 500 points, plus 2 for every second remaining and 10 for every different question asked. A new case always changes the culprit.</p><button className="button button-primary button-full" onClick={closeDialog}>{playing ? 'Back to the investigation' : 'Understood, detective'}<ArrowRight size={16} /></button>{playing && <p className="form-footnote">Your clock is paused while this guide is open.</p>}</Modal>}

          {dialog?.kind === 'about' && <Modal key="about" title="The logic behind the lies." eyebrow="JAVA & FIVE OOP CONCEPTS" onClose={closeDialog} className="about-modal"><p className="modal-lead">A small mystery, built around five big ideas.</p><p className="modal-copy">The browser edition uses React and TypeScript. The complete standalone Java edition contains the same randomized mystery, five-minute clock, suspects, evidence, diary, and verdicts, with no external libraries.</p><div className="oop-list">{OOP_CONCEPTS.map((concept, index) => <div key={concept.name}><span>0{index + 1}</span><div><h3>{concept.name}</h3><code>{concept.code}</code><p>{concept.text}</p></div></div>)}</div><a className="button button-primary button-full" href="/java/BlackwoodManor.java" download><Download size={17} />Download the Java game<Code2 size={17} /></a><div className="java-command"><span>RUN WITH JAVA 17 OR NEWER</span><code>java BlackwoodManor.java</code></div><p className="project-credits">Inspired by the Blackwood Manor concept by C Dhiya Gowda, Harshitha Tholkappian, Jaideepak L, and Gowtham Rahul.</p></Modal>}

          {dialog?.kind === 'suspect' && preview && <Modal key={`preview-${preview.id}`} title={preview.name} eyebrow="THE SUSPECT DOSSIER" onClose={closeDialog} className="dossier-modal"><div className="dossier-content"><img src={preview.image} alt={preview.fullName} /><div><p className="suspect-role">{preview.role}</p><h3>{preview.fullName}</h3><p>{preview.detail}</p><span className="dossier-status"><Fingerprint size={14} />Innocence unconfirmed</span></div></div><p className="dossier-quote">&ldquo;{preview.greeting}&rdquo;</p><button className="button button-primary button-full" onClick={() => { setDialog(null); begin(); }}>{hasCase ? 'Return to the investigation' : 'Begin your investigation'}<ArrowRight size={16} /></button></Modal>}

          {dialog?.kind === 'pause' && game && <Modal key="pause" title="The mystery can wait." eyebrow="INVESTIGATION PAUSED" onClose={closeDialog} className="pause-modal"><div className="paused-clock"><Clock3 size={28} strokeWidth={1.2} />{formatTime(game.remainingSeconds)}</div><p className="modal-lead">Take a breath, detective.<br />Your evidence is safe. The clock is stopped.</p><button className="button button-primary button-full" onClick={closeDialog}><Play size={15} />Resume investigation<ArrowRight size={16} /></button><button className="text-button pause-home" onClick={goHome}>Return to the manor</button></Modal>}

          {dialog?.kind === 'search' && game && <Modal key={`search-${dialog.roomId}-${dialog.spot}`} title={dialog.clue ? dialog.clue.title : 'A closer look.'} eyebrow={`${dialog.clue ? 'EVIDENCE DISCOVERED' : 'SEARCHING'} / ${getRoom(dialog.roomId).name.toUpperCase()}`} onClose={closeDialog}><div className={`finding-symbol ${dialog.clue ? 'clue-found' : ''}`}>{dialog.clue ? <Fingerprint size={36} strokeWidth={1.2} /> : <Search size={33} strokeWidth={1.2} />}</div><p className="finding-description">{dialog.description}</p>{dialog.clue ? game.player.hasClue(dialog.roomId) ? <><p className="already-collected"><CheckCheck size={15} />You've already recorded this evidence.</p><button className="button button-primary button-full" onClick={() => { closeDialog(); setView('diary'); }}><BookOpen size={16} />Open your clue diary<ArrowRight size={16} /></button></> : <><p className="finding-hint">A detail worth remembering. How does it fit their story?</p><button className="button button-primary button-full" onClick={() => collectClue(dialog.roomId)}><BookOpen size={16} />Collect evidence<ArrowRight size={16} /></button></> : <><p className="finding-hint">No evidence here. Keep looking, detective.</p><button className="button button-ghost button-full" onClick={closeDialog}>Continue searching<ArrowRight size={16} /></button></>}</Modal>}

          {dialog?.kind === 'accusation' && game && <Modal key="accusation" title="The verdict awaits." eyebrow="FIVE CLUES. ONE FINAL DECISION." onClose={closeDialog} className="accusation-modal"><p className="modal-lead">The evidence is in. Who murdered Lord Blackwood?</p><div className="accusation-list" role="radiogroup" aria-label="Choose the murderer">{SUSPECTS.map((person) => <button key={person.id} className={accused === person.id ? 'selected' : ''} role="radio" aria-checked={accused === person.id} onClick={() => setAccused(person.id)} onKeyDown={(event) => { if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return; event.preventDefault(); const index = SUSPECTS.findIndex((s) => s.id === person.id); const next = SUSPECTS[(index + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1) + SUSPECTS.length) % SUSPECTS.length]; setAccused(next.id); (event.currentTarget.parentElement?.querySelectorAll('button')[SUSPECTS.findIndex((s) => s.id === next.id)] as HTMLButtonElement)?.focus(); }}><img src={person.image} alt="" /><span><strong>{person.name}</strong><small>{person.fullName} <span>/</span> {person.role}</small></span><span className="radio-indicator">{accused === person.id && <Check size={12} />}</span></button>)}</div><div className="accusation-warning"><ShieldAlert size={17} /><p>One accusation. No second chances.<br />A wrong verdict lets the real murderer escape.</p></div><button className="button button-primary button-full" disabled={!accused || !game.canAccuse} onClick={submitAccusation}><Fingerprint size={17} />{accused ? `Accuse ${getSuspect(accused).name}` : 'Choose your suspect'}<ChevronRight size={17} /></button><button className="text-button review-evidence" onClick={() => { closeDialog(); setView('diary'); }}><BookOpen size={14} />Review the evidence first</button></Modal>}
        </AnimatePresence>
        <AnimatePresence>{toast && <div className="toast" role="status"><CheckCheck size={18} /><p>{toast}</p><button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={15} /></button></div>}</AnimatePresence>
      </div>
    </MotionConfig>
  );
}