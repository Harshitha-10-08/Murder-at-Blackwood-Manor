import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BedDouble, BookOpen, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp, Clock3, Feather, Fingerprint, FlaskConical, Library, LockKeyhole, MapPin, MessageSquare, NotebookPen, Pause, Search, Trees, Utensils } from 'lucide-react';
import { getRoom, getSuspect, QUESTIONS, ROOMS, SUSPECTS } from '../game/data';
import type { QuestionId, RoomId, SuspectId } from '../game/data';
import { formatTime, Game } from '../game/engine';

export type GameView = 'rooms' | 'suspects' | 'diary';
const ROOM_ICONS = { study: BookOpen, kitchen: Utensils, garden: Trees, library: Library, quarters: BedDouble };

interface InvestigationProps {
  game: Game;
  view: GameView;
  setView: (view: GameView) => void;
  onSearch: (room: RoomId, spot: number) => void;
  onQuestion: (suspect: SuspectId, question: QuestionId) => void;
  onNotes: (text: string) => void;
  onPause: () => void;
  onAccuse: () => void;
}

export function Investigation({ game, view, setView, onSearch, onQuestion, onNotes, onPause, onAccuse }: InvestigationProps) {
  const [roomId, setRoomId] = useState<RoomId>('study');
  const [suspectId, setSuspectId] = useState<SuspectId>('clara');
  const [questionId, setQuestionId] = useState<QuestionId | null>(null);
  const [diaryTab, setDiaryTab] = useState<'evidence' | 'statements'>('evidence');
  const [hintOpen, setHintOpen] = useState(false);
  const room = getRoom(roomId);
  const suspect = getSuspect(suspectId);
  const selectedStatement = game.player.statements.find((statement) => statement.suspectId === suspectId && statement.questionId === questionId);
  const nextRoom = ROOMS.find((r) => !game.player.hasClue(r.id));
  const titles = { rooms: 'Every room has a secret.', suspects: 'Listen carefully. Trust cautiously.', diary: 'The details make the difference.' };

  return (
    <motion.main className="investigation site-container" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
      <div className="case-toolbar">
        <div><p className="eyebrow">CASE FILE NO. 001 <span className="label-divider">/</span> OCTOBER 24, 1893</p><h1>The Blackwood investigation</h1></div>
        <div className={`timer ${game.remainingSeconds <= 60 ? 'timer-urgent' : ''}`}><div><span className="timer-label">{game.status === 'paused' ? 'INVESTIGATION PAUSED' : 'TIME REMAINING'}</span><span className="timer-time"><Clock3 size={21} /><span role="timer" aria-label={`${Math.floor(game.remainingSeconds / 60)} minutes ${game.remainingSeconds % 60} seconds remaining`}>{formatTime(game.remainingSeconds)}</span></span></div><button className="icon-button pause-button" onClick={onPause} aria-label="Pause investigation"><Pause size={16} /></button></div>
      </div>
      <nav className="mobile-game-tabs" aria-label="Investigation views"><button className={view === 'rooms' ? 'active' : ''} onClick={() => setView('rooms')}>Explore</button><button className={view === 'suspects' ? 'active' : ''} onClick={() => setView('suspects')}>Suspects</button><button className={view === 'diary' ? 'active' : ''} onClick={() => setView('diary')}>Clue diary <span>{game.clues.length}/5</span></button></nav>
      <div className="workspace-heading"><p>{titles[view]}</p><span>{view === 'rooms' ? 'Search carefully. Evidence is hiding in plain sight.' : view === 'suspects' ? 'Every answer is saved to your clue diary.' : 'Your discoveries, statements, and working theory.'}</span></div>

      <AnimatePresence mode="wait">
        {view === 'rooms' && (
          <motion.div className="room-explorer" key="rooms" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <aside className="room-navigator"><p className="navigation-label">EXPLORE THE MANOR</p><div className="room-list">{ROOMS.map((item, index) => {
              const Icon = ROOM_ICONS[item.id];
              return <button key={item.id} className={`room-nav-item ${item.id === roomId ? 'selected' : ''}`} onClick={() => setRoomId(item.id)} aria-pressed={item.id === roomId}><Icon size={19} strokeWidth={1.35} /><span><strong>{item.name}</strong><small>{game.player.hasClue(item.id) ? 'Evidence collected' : item.location}</small></span>{game.player.hasClue(item.id) ? <Check size={16} className="collected-mark" /> : <span className="room-nav-number">0{index + 1}</span>}</button>;
            })}</div><div className="navigator-note"><LockKeyhole size={17} /><p>The manor is sealed.<br />The truth is still inside.</p></div></aside>
            <div className="room-main">
              <AnimatePresence mode="wait"><motion.div className="room-scene" key={roomId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }}>
                <div className={`scene-image ${roomId !== 'study' ? 'scene-mosaic' : ''}`} style={{ backgroundImage: `url(${roomId === 'study' ? '/images/manor-study.jpg' : '/images/manor-rooms.jpg'})`, backgroundPosition: room.backgroundPosition }} />
                <div className="scene-overlay" />
                <span className={`scene-clue-status ${game.player.hasClue(roomId) ? 'found' : ''}`}>{game.player.hasClue(roomId) ? <CheckCheck size={14} /> : <Search size={14} />}{game.player.hasClue(roomId) ? 'Evidence secured' : '1 hidden clue'}</span>
                <div className="scene-copy"><p className="eyebrow"><MapPin size={12} />{room.location}</p><h2>{room.name}</h2><p className="scene-description">{room.description}</p></div>
              </motion.div></AnimatePresence>
              <div className="search-choices"><p className="navigation-label">WHERE WILL YOU LOOK?</p><div>{room.spots.map((spot, index) => <button className={`search-spot ${game.player.hasClue(roomId) && index === room.clueSpot ? 'searched' : ''}`} onClick={() => onSearch(roomId, index)} key={`${roomId}-${spot.name}`}><span>{game.player.hasClue(roomId) && index === room.clueSpot ? <Check size={15} /> : <Search size={15} />}{spot.name}</span><ChevronRight size={16} /></button>)}</div></div>
            </div>
          </motion.div>
        )}

        {view === 'suspects' && (
          <motion.div className="interrogation-layout" key="suspects" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <aside className="room-navigator suspect-navigator"><p className="navigation-label">FIVE PEOPLE. FIVE STORIES.</p><div className="room-list">{SUSPECTS.map((person) => {
              const asked = game.player.statements.filter((s) => s.suspectId === person.id).length;
              return <button key={person.id} className={`suspect-nav-item ${person.id === suspectId ? 'selected' : ''}`} onClick={() => { setSuspectId(person.id); setQuestionId(null); }} aria-pressed={person.id === suspectId}><img src={person.image} alt="" /><span><strong>{person.name}</strong><small>{asked ? `${asked} of 3 questions asked` : person.role}</small></span>{asked === 3 && <Check size={15} className="collected-mark" />}</button>;
            })}</div></aside>
            <div className="interview-main"><div className="interview-portrait"><img src={suspect.image} alt={suspect.fullName} /><div><span className="eyebrow">PERSON OF INTEREST</span><p>{suspect.fullName}</p></div></div><div className="interview-content"><p className="eyebrow">{suspect.role}</p><h2>{suspect.name}</h2><div className="dialogue-area"><AnimatePresence mode="wait"><motion.div key={`${suspectId}-${questionId}`} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>{questionId && <p className="asked-question">{QUESTIONS.find((q) => q.id === questionId)?.full}</p>}<blockquote>&ldquo;{selectedStatement?.answer || suspect.greeting}&rdquo;</blockquote>{selectedStatement && <p className="saved-statement"><Check size={12} />Statement saved to your diary</p>}</motion.div></AnimatePresence></div><div className="question-options"><p className="navigation-label">YOUR QUESTIONS</p>{QUESTIONS.map((question) => {
              const asked = game.player.statements.some((s) => s.suspectId === suspectId && s.questionId === question.id);
              return <button key={question.id} className={questionId === question.id ? 'chosen-question' : ''} onClick={() => { onQuestion(suspectId, question.id); setQuestionId(question.id); }}><span>{asked ? <Check size={14} /> : <MessageSquare size={14} />}{question.label}</span><ArrowRight size={14} /></button>;
            })}</div></div></div>
          </motion.div>
        )}

        {view === 'diary' && (
          <motion.div className="diary-layout" key="diary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div className="diary-main"><div className="diary-tabs"><button className={diaryTab === 'evidence' ? 'active' : ''} onClick={() => setDiaryTab('evidence')}><Fingerprint size={16} />Evidence <span>{game.clues.length}/5</span></button><button className={diaryTab === 'statements' ? 'active' : ''} onClick={() => setDiaryTab('statements')}><MessageSquare size={16} />Statements <span>{game.player.statements.length}</span></button></div>
              {diaryTab === 'evidence' ? <div className="evidence-list">{ROOMS.map((item, index) => {
                const clue = game.clues.find((c) => c.id === item.id);
                return <article key={item.id} className={`evidence-entry ${!clue ? 'undiscovered' : ''}`}><span className="evidence-number">0{index + 1}</span><div><p className="eyebrow">{item.name}</p><h3>{clue?.title || 'A piece of the puzzle, still missing.'}</h3>{clue ? <p>{clue.description}</p> : <button className="text-button" onClick={() => { setRoomId(item.id); setView('rooms'); }}>Search this room<ArrowRight size={13} /></button>}</div>{clue ? <Check size={17} /> : <LockKeyhole size={17} />}</article>;
              })}</div> : <div className="statement-list">{SUSPECTS.map((person) => {
                const statements = game.player.statements.filter((s) => s.suspectId === person.id);
                return <details key={person.id} open={statements.length > 0}><summary><img src={person.image} alt="" /><span><strong>{person.name}</strong><small>{statements.length} statements recorded</small></span><ChevronDown size={17} /></summary>{statements.length ? statements.map((statement) => <div className="recorded-statement" key={statement.questionId}><p className="eyebrow">{QUESTIONS.find((q) => q.id === statement.questionId)?.label}</p><p>&ldquo;{statement.answer}&rdquo;</p></div>) : <button className="text-button" onClick={() => { setSuspectId(person.id); setQuestionId(null); setView('suspects'); }}>Question {person.name}<ArrowRight size={14} /></button>}</details>;
              })}</div>}
            </div>
            <aside className="diary-aside"><div className="working-theory"><NotebookPen size={22} strokeWidth={1.3} /><h3>Your working theory</h3><p>A name. A contradiction. A detail you don't want to forget.</p><label className="sr-only" htmlFor="detective-notes">Your detective notes</label><textarea id="detective-notes" placeholder="The evidence seems to suggest..." value={game.player.notes} onChange={(event) => onNotes(event.target.value)} maxLength={2000} /><span className="notes-saved"><Check size={12} />Saved on this device</span></div><div className="hint-area"><button onClick={() => setHintOpen(!hintOpen)} aria-expanded={hintOpen}><span><CircleHelp size={16} />Need a little nudge?</span><ChevronDown size={15} /></button>{hintOpen && <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>{nextRoom ? `Take a closer look at ${nextRoom.spots[nextRoom.clueSpot].name.toLowerCase()} in ${nextRoom.name.toLowerCase()}. There is something there worth recording.` : 'Match the initials on the trunk and the letter to a suspect\'s full name. Then compare their alibi with the trace left in the study. The killer\'s story cannot explain the physical evidence.'}</motion.p>}</div></aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="investigation-bottom"><button className="evidence-progress" onClick={() => setView('diary')} aria-label={`Open clue diary, ${game.clues.length} of 5 clues collected`}><div><Feather size={16} /><span>Evidence collected</span><strong>{game.clues.length}<span> / 5</span></strong></div><span className="progress-track">{ROOMS.map((item) => <span key={item.id} className={game.player.hasClue(item.id) ? 'complete' : ''} />)}</span></button><div className="verdict-action">{game.clues.length < 5 && <span className="unlock-note">Find all five clues to unlock your verdict.</span>}<button className="button button-primary accusation-button" disabled={!game.canAccuse} onClick={onAccuse}>{game.canAccuse ? <Fingerprint size={16} /> : <LockKeyhole size={15} />}Make an accusation{game.canAccuse && <ArrowRight size={16} />}</button></div></div>
      <p className="game-footnote"><FlaskConical size={13} />The truth is in the details, detective. Your case saves automatically.</p>
    </motion.main>
  );
}