import { getSuspect, ROOMS, SCENARIOS, SUSPECTS } from './data';
import type { QuestionId, RoomId, RoomProfile, SuspectId, SuspectProfile } from './data';

export type GameStatus = 'playing' | 'paused' | 'won' | 'lost' | 'expired';
export interface Statement { suspectId: SuspectId; questionId: QuestionId; answer: string }
export interface ClueData { id: RoomId; title: string; description: string; location: string }
export interface SavedGame {
  version: 1;
  culpritId: SuspectId;
  detective: string;
  clueIds: RoomId[];
  statements: Statement[];
  notes: string;
  deadline: number;
  pausedSeconds: number;
  pausedMilliseconds?: number;
  status: GameStatus;
  accusation: SuspectId | null;
  finishedSeconds: number;
}

interface Inspectable { inspect(): string }

abstract class Person {
  protected constructor(private readonly personName: string) {}
  get name() { return this.personName; }
  abstract introduce(): string;
}

export class Player extends Person {
  private readonly evidence = new Set<RoomId>();
  private readonly interviews = new Map<string, Statement>();
  private notebook = '';

  constructor(name: string) { super(name); }
  introduce() { return `Detective ${this.name}, assigned to the Blackwood case.`; }
  get clueIds() { return [...this.evidence]; }
  get statements() { return [...this.interviews.values()]; }
  get notes() { return this.notebook; }
  collect(id: RoomId) { this.evidence.add(id); }
  hasClue(id: RoomId) { return this.evidence.has(id); }
  record(statement: Statement) { this.interviews.set(`${statement.suspectId}:${statement.questionId}`, statement); }
  writeNotes(text: string) { this.notebook = text.slice(0, 2000); }
}

abstract class Suspect extends Person {
  constructor(protected readonly profile: SuspectProfile) { super(profile.fullName); }
  introduce() { return this.profile.greeting; }
  abstract answer(question: QuestionId): string;
}

class InnocentSuspect extends Suspect {
  constructor(profile: SuspectProfile, private readonly observation: string) { super(profile); }
  answer(question: QuestionId) {
    if (question === 'alibi') return this.profile.alibi;
    if (question === 'motive') return this.profile.motive;
    return this.observation;
  }
}

class GuiltySuspect extends Suspect {
  answer(question: QuestionId) { return this.profile.guiltyAnswers[question]; }
}

export class Clue implements Inspectable {
  constructor(public readonly data: ClueData) {}
  inspect() { return this.data.description; }
}

export class Room implements Inspectable {
  constructor(public readonly profile: RoomProfile, public readonly clue: Clue) {}
  inspect() { return this.profile.description; }
  search(spot: number) {
    if (!Number.isInteger(spot) || !this.profile.spots[spot]) throw new Error('Choose a place to search.');
    return spot === this.profile.clueSpot ? this.clue : this.profile.spots[spot].description;
  }
}

export class Game {
  readonly player: Player;
  readonly rooms: Room[];
  private readonly suspects = new Map<SuspectId, Suspect>();
  private readonly discovered = new Set<RoomId>();
  private currentStatus: GameStatus;
  private deadline: number;
  private pausedMilliseconds: number;
  private finalSeconds: number;
  private accused: SuspectId | null;

  private constructor(private readonly culpritId: SuspectId, saved?: SavedGame, detective = 'Detective') {
    this.player = new Player(saved?.detective || detective);
    this.currentStatus = saved?.status || 'playing';
    this.deadline = saved?.deadline ?? Date.now() + 300_000;
    this.pausedMilliseconds = saved?.pausedMilliseconds ?? (saved?.pausedSeconds ?? 300) * 1000;
    this.finalSeconds = saved?.finishedSeconds ?? 0;
    this.accused = saved?.accusation ?? null;
    const scenario = SCENARIOS[culpritId];
    const clues: ClueData[] = [
      { id: 'study', title: scenario.traceTitle, description: scenario.trace, location: 'The study' },
      { id: 'kitchen', title: 'The poisoned glass', description: 'A mixing glass in the washbasin holds foxglove residue and traces of brandy, matching Lord Blackwood\'s drink in the study. The dinner glasses are clean. Someone prepared his drink separately, shortly before ten.', location: 'The kitchen' },
      { id: 'garden', title: 'Footprints in the rain', description: scenario.footprints, location: 'The garden' },
      { id: 'library', title: 'An unfinished letter', description: scenario.letter, location: 'The library' },
      { id: 'quarters', title: 'A hidden bottle', description: scenario.bottle, location: 'Servants\' quarters' },
    ];
    this.rooms = ROOMS.map((profile) => new Room(profile, new Clue(clues.find((clue) => clue.id === profile.id)!)));
    // The same question dispatches to a different implementation for guilty and innocent people.
    SUSPECTS.forEach((profile) => this.suspects.set(profile.id, profile.id === culpritId
      ? new GuiltySuspect(profile)
      : new InnocentSuspect(profile, scenario.observation)));
    saved?.clueIds.forEach((id) => { this.player.collect(id); this.discovered.add(id); });
    saved?.statements.forEach((statement) => this.player.record(statement));
    this.player.writeNotes(saved?.notes || '');
    this.checkTimeout();
  }

  static start(detective: string, previousCulprit?: SuspectId) {
    const pool = SUSPECTS.filter((suspect) => suspect.id !== previousCulprit);
    const culprit = pool[Math.floor(Math.random() * pool.length)].id;
    return new Game(culprit, undefined, detective.trim().slice(0, 30) || 'Detective');
  }

  static restore(value: unknown): Game | null {
    if (!value || typeof value !== 'object') return null;
    const saved = value as SavedGame;
    if (saved.version !== 1 || !SUSPECTS.some((s) => s.id === saved.culpritId)) return null;
    if (!['playing', 'paused', 'won', 'lost', 'expired'].includes(saved.status)) return null;
    if (!Number.isFinite(saved.deadline) || !Number.isFinite(saved.pausedSeconds) || saved.pausedSeconds < 0 || saved.pausedSeconds > 300) return null;
    if (saved.pausedMilliseconds !== undefined && (!Number.isFinite(saved.pausedMilliseconds) || saved.pausedMilliseconds < 0 || saved.pausedMilliseconds > 300_000)) return null;
    if (!Number.isFinite(saved.finishedSeconds) || saved.finishedSeconds < 0 || saved.finishedSeconds > 300) return null;
    if (typeof saved.detective !== 'string' || typeof saved.notes !== 'string') return null;
    if (!Array.isArray(saved.clueIds) || !saved.clueIds.every((id) => ROOMS.some((r) => r.id === id))) return null;
    if (!Array.isArray(saved.statements) || !saved.statements.every((s) => s && SUSPECTS.some((p) => p.id === s.suspectId) && ['alibi', 'motive', 'observation'].includes(s.questionId) && typeof s.answer === 'string')) return null;
    if (saved.accusation !== null && !SUSPECTS.some((s) => s.id === saved.accusation)) return null;
    return new Game(saved.culpritId, saved);
  }

  get status() { return this.currentStatus; }
  get isFinished() { return ['won', 'lost', 'expired'].includes(this.currentStatus); }
  get remainingSeconds() {
    if (this.isFinished) return this.finalSeconds;
    if (this.currentStatus === 'paused') return Math.ceil(this.pausedMilliseconds / 1000);
    return Math.max(0, Math.min(300, Math.ceil((this.deadline - Date.now()) / 1000)));
  }
  get canAccuse() { return this.player.clueIds.length === 5 && this.currentStatus === 'playing' && this.remainingSeconds > 0; }
  get clues() { return this.rooms.filter((r) => this.player.hasClue(r.profile.id)).map((r) => r.clue.data); }
  get score() { return this.currentStatus === 'won' ? 500 + this.finalSeconds * 2 + this.player.statements.length * 10 : 0; }
  get accusation() { return this.accused ? getSuspect(this.accused) : null; }
  get reveal() { return this.isFinished ? { culprit: getSuspect(this.culpritId), ...SCENARIOS[this.culpritId] } : null; }

  checkTimeout() {
    if (this.currentStatus === 'playing' && this.remainingSeconds === 0) {
      this.currentStatus = 'expired';
      this.finalSeconds = 0;
    }
  }

  private requirePlaying() {
    this.checkTimeout();
    if (this.currentStatus !== 'playing') throw new Error('The investigation is not currently running.');
  }

  search(roomId: RoomId, spot: number) {
    this.requirePlaying();
    const room = this.rooms.find((item) => item.profile.id === roomId);
    if (!room) throw new Error('That room does not exist.');
    const result = room.search(spot);
    if (result instanceof Clue) this.discovered.add(roomId);
    return result;
  }

  collect(roomId: RoomId) {
    this.requirePlaying();
    if (!this.discovered.has(roomId)) throw new Error('Find the evidence before collecting it.');
    this.player.collect(roomId);
  }

  question(suspectId: SuspectId, questionId: QuestionId) {
    this.requirePlaying();
    const suspect = this.suspects.get(suspectId);
    if (!suspect) throw new Error('That suspect does not exist.');
    const statement = { suspectId, questionId, answer: suspect.answer(questionId) };
    this.player.record(statement);
    return statement;
  }

  writeNotes(text: string) { if (!this.isFinished) this.player.writeNotes(text); }

  pause() {
    this.checkTimeout();
    if (this.currentStatus !== 'playing') return;
    this.pausedMilliseconds = Math.max(0, this.deadline - Date.now());
    this.currentStatus = 'paused';
  }

  resume() {
    if (this.currentStatus !== 'paused') return;
    this.deadline = Date.now() + this.pausedMilliseconds;
    this.currentStatus = 'playing';
  }

  accuse(suspectId: SuspectId) {
    this.requirePlaying();
    if (!this.canAccuse) throw new Error('Collect all five clues before making your accusation.');
    if (!this.suspects.has(suspectId)) throw new Error('Choose one of the five suspects.');
    this.finalSeconds = this.remainingSeconds;
    this.accused = suspectId;
    this.currentStatus = suspectId === this.culpritId ? 'won' : 'lost';
  }

  serialize(): SavedGame {
    return {
      version: 1, culpritId: this.culpritId, detective: this.player.name,
      clueIds: this.player.clueIds, statements: this.player.statements, notes: this.player.notes,
      deadline: this.deadline, pausedSeconds: Math.ceil(this.pausedMilliseconds / 1000), pausedMilliseconds: this.pausedMilliseconds, status: this.currentStatus,
      accusation: this.accused, finishedSeconds: this.finalSeconds,
    };
  }
}

export const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;