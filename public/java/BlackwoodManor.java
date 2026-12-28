import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.LongSupplier;


public final class BlackwoodManor {
    private static final long FIVE_MINUTES = TimeUnit.MINUTES.toNanos(5);
    private static final Random RANDOM = new Random();

    enum SuspectId { CLARA, HARGROVE, MARCO, TOM, EVELYN }
    enum RoomId { STUDY, KITCHEN, GARDEN, LIBRARY, QUARTERS }
    enum Status { PLAYING, PAUSED, WON, LOST, EXPIRED }

    enum Question {
        ALIBI("Where were you when the clock struck ten?"),
        MOTIVE("How were things between you and Lord Blackwood?"),
        OBSERVATION("Did you notice anything unusual tonight?");

        private final String text;
        Question(String text) { this.text = text; }
        public String text() { return text; }
    }

    interface Inspectable {
        String inspect();
    }

    abstract static class Person {
        private final String name;

        protected Person(String name) {
            this.name = Objects.requireNonNull(name);
        }

        public final String name() { return name; }
        public abstract String introduce();
    }

    record Statement(SuspectId suspect, Question question, String answer) {}

    static final class Player extends Person {
        private final Set<RoomId> evidence = EnumSet.noneOf(RoomId.class);
        private final Map<String, Statement> statements = new LinkedHashMap<>();
        private String notes = "";

        Player(String name) { super(name); }

        @Override
        public String introduce() {
            return "Detective " + name() + ", assigned to the Blackwood case.";
        }

        public Set<RoomId> evidence() { return Set.copyOf(evidence); }
        public List<Statement> statements() { return List.copyOf(statements.values()); }
        public String notes() { return notes; }
        public boolean hasEvidence(RoomId room) { return evidence.contains(room); }

        private void collect(RoomId room) { evidence.add(room); }
        private void record(Statement statement) {
            statements.put(statement.suspect() + ":" + statement.question(), statement);
        }
        private void writeNotes(String text) {
            notes = text.substring(0, Math.min(text.length(), 2000));
        }
    }

    record Profile(
        String name, String fullName, String role, String detail,
        String alibi, String motive, String greeting, Map<Question, String> lies
    ) {}

    abstract static class Suspect extends Person {
        private final SuspectId id;
        protected final Profile profile;

        Suspect(SuspectId id, Profile profile) {
            super(profile.fullName());
            this.id = id;
            this.profile = profile;
        }

        public SuspectId id() { return id; }
        public Profile profile() { return profile; }

        @Override
        public String introduce() { return profile.greeting(); }

        public abstract String answer(Question question);
    }

    static final class TruthfulSuspect extends Suspect {
        private final String observation;

        TruthfulSuspect(SuspectId id, Profile profile, String observation) {
            super(id, profile);
            this.observation = observation;
        }

        @Override
        public String answer(Question question) {
            return switch (question) {
                case ALIBI -> profile.alibi();
                case MOTIVE -> profile.motive();
                case OBSERVATION -> observation;
            };
        }
    }

    static final class LyingSuspect extends Suspect {
        LyingSuspect(SuspectId id, Profile profile) { super(id, profile); }

        @Override
        public String answer(Question question) { return profile.lies().get(question); }
    }

    static final class Clue implements Inspectable {
        private final RoomId room;
        private final String title;
        private final String description;

        Clue(RoomId room, String title, String description) {
            this.room = room;
            this.title = title;
            this.description = description;
        }

        public RoomId room() { return room; }
        public String title() { return title; }

        @Override
        public String inspect() { return description; }
    }

    record SearchSpot(String name, String emptyDescription) {}
    record SearchResult(String description, Clue clue) {
        boolean foundEvidence() { return clue != null; }
    }

    static final class Room implements Inspectable {
        private final RoomId id;
        private final String name;
        private final String description;
        private final List<SearchSpot> spots;
        private final int clueSpot;
        private final Clue clue;

        Room(RoomId id, String name, String description, List<SearchSpot> spots,
             int clueSpot, Clue clue) {
            this.id = id;
            this.name = name;
            this.description = description;
            this.spots = List.copyOf(spots);
            this.clueSpot = clueSpot;
            this.clue = clue;
        }

        public RoomId id() { return id; }
        public String name() { return name; }
        public List<SearchSpot> spots() { return spots; }

        @Override
        public String inspect() { return description; }

        public SearchResult search(int spot) {
            if (spot < 0 || spot >= spots.size()) {
                throw new IllegalArgumentException("Choose one of the three places to search.");
            }
            return spot == clueSpot
                ? new SearchResult(clue.inspect(), clue)
                : new SearchResult(spots.get(spot).emptyDescription(), null);
        }
    }

    record Scenario(
        String traceTitle, String trace, String footprints, String letter,
        String bottle, String observation, String confession, String motive
    ) {}

    static final class Game {
        private final Player player;
        private final SuspectId culprit;
        private final List<Room> rooms;
        private final Map<SuspectId, Suspect> suspects = new EnumMap<>(SuspectId.class);
        private final Set<RoomId> discovered = EnumSet.noneOf(RoomId.class);
        private final LongSupplier clock;
        private Status status = Status.PLAYING;
        private long deadline;
        private long pausedNanos;
        private long finalNanos;
        private SuspectId accused;

        Game(String name, SuspectId culprit, LongSupplier clock) {
            this.clock = clock;
            this.culprit = culprit;
            String cleanName = name == null ? "" : name.strip();
            this.player = new Player(cleanName.isEmpty() ? "Detective"
                : cleanName.substring(0, Math.min(cleanName.length(), 30)));
            this.deadline = clock.getAsLong() + FIVE_MINUTES;
            this.rooms = createRooms(SCENARIOS.get(culprit));
            for (SuspectId id : SuspectId.values()) {
                Suspect suspect = id == culprit
                    ? new LyingSuspect(id, PROFILES.get(id))
                    : new TruthfulSuspect(id, PROFILES.get(id), SCENARIOS.get(culprit).observation());
                suspects.put(id, suspect);
            }
        }

        static Game start(String name, SuspectId previousCulprit) {
            List<SuspectId> choices = new ArrayList<>(List.of(SuspectId.values()));
            choices.remove(previousCulprit);
            return new Game(name, choices.get(RANDOM.nextInt(choices.size())), System::nanoTime);
        }

        public Player player() { return player; }
        public List<Room> rooms() { return Collections.unmodifiableList(rooms); }
        public Suspect suspect(SuspectId id) { return suspects.get(id); }
        public Status status() { checkTimeout(); return status; }
        public boolean finished() {
            checkTimeout();
            return status == Status.WON || status == Status.LOST || status == Status.EXPIRED;
        }

        public long timeLeftNanos() {
            if (status == Status.PAUSED) return pausedNanos;
            if (status == Status.WON || status == Status.LOST || status == Status.EXPIRED) return finalNanos;
            return Math.max(0, deadline - clock.getAsLong());
        }

        public int secondsLeft() {
            return (int) Math.min(300, (timeLeftNanos() + 999_999_999L) / 1_000_000_000L);
        }

        public void checkTimeout() {
            if (status == Status.PLAYING && timeLeftNanos() == 0) {
                status = Status.EXPIRED;
                finalNanos = 0;
            }
        }

        private void requirePlaying() {
            checkTimeout();
            if (status != Status.PLAYING) {
                throw new IllegalStateException("The investigation is not running.");
            }
        }

        public SearchResult search(RoomId room, int spot) {
            requirePlaying();
            SearchResult result = rooms.get(room.ordinal()).search(spot);
            if (result.foundEvidence()) discovered.add(room);
            return result;
        }

        public void collect(RoomId room) {
            requirePlaying();
            if (!discovered.contains(room)) {
                throw new IllegalStateException("Find the clue before collecting it.");
            }
            player.collect(room);
        }

        public Statement question(SuspectId id, Question question) {
            requirePlaying();
            // Runtime polymorphism: Game never needs to ask which subclass this is.
            String answer = suspects.get(id).answer(question);
            Statement statement = new Statement(id, question, answer);
            player.record(statement);
            return statement;
        }

        public void writeNotes(String text) {
            requirePlaying();
            player.writeNotes(text);
        }

        public boolean canAccuse() {
            checkTimeout();
            return status == Status.PLAYING && player.evidence().size() == 5;
        }

        public void accuse(SuspectId id) {
            requirePlaying();
            if (!canAccuse()) throw new IllegalStateException("Collect all five clues first.");
            Objects.requireNonNull(id, "Choose a suspect.");
            finalNanos = timeLeftNanos();
            accused = id;
            status = id == culprit ? Status.WON : Status.LOST;
        }

        public void pause() {
            requirePlaying();
            pausedNanos = timeLeftNanos();
            status = Status.PAUSED;
        }

        public void resume() {
            if (status != Status.PAUSED) return;
            deadline = clock.getAsLong() + pausedNanos;
            status = Status.PLAYING;
        }

        public int score() {
            return status == Status.WON
                ? 500 + secondsLeft() * 2 + player.statements().size() * 10 : 0;
        }

        public SuspectId revealCulprit() {
            if (!finished()) throw new IllegalStateException("The case is not closed yet.");
            return culprit;
        }
    }

    private static Profile profile(
        String name, String fullName, String role, String detail,
        String alibi, String motive, String greeting, String falseAlibi, String falseMotive
    ) {
        return new Profile(name, fullName, role, detail, alibi, motive, greeting,
            Map.of(
                Question.ALIBI, falseAlibi,
                Question.MOTIVE, falseMotive,
                Question.OBSERVATION, "The garden door stayed locked all evening. Nobody could have used it. I am absolutely certain."
            ));
    }

    private static final Map<SuspectId, Profile> PROFILES = Map.of(
        SuspectId.CLARA, profile(
            "Clara", "Clara Whitmore", "The maid",
            "Quiet and observant, Clara wears a black lace uniform and small heeled boots.",
            "I was folding linen in the east passage with Mrs. Finch, the housekeeper. We heard the ten o'clock bell together.",
            "He accused me of taking a silver brooch. It was found in his own coat. He never apologised, but the matter was settled.",
            "I have put the house in order, detective. Some things cannot be put right.",
            "I was alone in the linen room all evening. I never entered the study, not even to clean it.",
            "His lordship was always kind to me. There was never any trouble, and no talk of dismissing me."
        ),
        SuspectId.HARGROVE, profile(
            "Mr. Hargrove", "Arthur Hargrove", "The butler",
            "Twenty years of service. A silver-buttoned tailcoat, polished shoes, and the keys to every door.",
            "I was taking inventory of the dining-room silver with the night porter. He stayed until a quarter past ten.",
            "There were discrepancies in the accounts, but the bank confirmed a clerical error this morning. I was cleared.",
            "A terrible business. I trust we can conduct this inquiry with discretion.",
            "I spent the entire evening alone polishing silver in the dining room. I never entered the study.",
            "Our accounts were impeccable. His lordship trusted me completely. There was no dispute."
        ),
        SuspectId.MARCO, profile(
            "Marco", "Marco Bellini", "The chef",
            "A hot temper, a flour-dusted white jacket, and flat-soled kitchen clogs. Marco treasures his family recipes.",
            "I was baking bread with the scullery maid. The first batch came out just after ten. Neither of us left the kitchen.",
            "We argued about dinner! But he apologised afterwards. I was angry, not murderous.",
            "If you came to ask about the shouting, ask. I am a chef, not a saint.",
            "I was alone in the kitchen preparing bread. I never left it, and I certainly never entered the study.",
            "There was no argument. His lordship loved my work and would never have stolen a recipe or dismissed me."
        ),
        SuspectId.TOM, profile(
            "Old Tom", "Thomas Reed", "The gardener",
            "A worn green wool coat, heavy boots with a chipped left heel, and forty years of knowledge of the grounds.",
            "I was fixing a lantern with the stable boy in the potting shed. We heard the ten o'clock bell together.",
            "He threatened to demolish my cottage. But his solicitor brought a new lease yesterday. The place is safe.",
            "A house has roots, same as a tree. Something in this one has been rotting.",
            "I was alone in my cottage, asleep by nine. I never came near the manor or the study all evening.",
            "My cottage was never in danger. His lordship and I got along fine. Not a cross word."
        ),
        SuspectId.EVELYN, profile(
            "Miss Evelyn", "Evelyn Vale", "The librarian",
            "A dark dress, square-buckled boots, and a burgundy ribbon between the pages of her favourite book.",
            "I catalogued books with the visiting solicitor from half past nine until the alarm. He can confirm every minute.",
            "A rare book disappeared, but we found it in a guest's room yesterday. My name was cleared.",
            "Every mystery has an answer. The difficulty is knowing which details matter.",
            "I was alone in the library all evening, cataloguing first editions. I never went near the study.",
            "No books were missing. There were no disagreements. His lordship valued my work enormously."
        )
    );

    private static final Map<SuspectId, Scenario> SCENARIOS = Map.of(
        SuspectId.CLARA, new Scenario(
            "A fragment of black lace",
            "Black lace caught on the study desk matches the maid's uniform. A trace of spilled brandy darkens one edge.",
            "Fresh small, heeled boot prints lead from the foxglove bed to the study door. They match the maid's boots and were made after rain began at 9:45.",
            "An unfinished letter: 'C.W. has pawned another heirloom. Tomorrow I shall dismiss her and inform the police. Her sister's troubles are no excuse.'",
            "In a trunk marked C.W., an almost empty foxglove tincture bottle is wrapped in a torn lace cuff. The base is muddy.",
            "Near ten, I heard light footsteps and the rustle of a maid's skirts in the garden passage. Whoever it was hurried towards the study.",
            "He would have sent me to prison. My sister would have had no one. I only needed him to give me more time.",
            "Facing dismissal and arrest for pawning silver, Clara poisoned Blackwood to protect herself and her sister."
        ),
        SuspectId.HARGROVE, new Scenario(
            "A silver livery button",
            "A silver button lies beneath the study desk. It bears the manor crest, a design used only on the butler's tailcoat.",
            "Fresh narrow dress-shoe prints lead from the foxglove bed to the study door. They match the butler's footwear and were made after the 9:45 rain.",
            "An unfinished letter: 'A.H. has stolen from the household accounts for years. The audit is conclusive. I shall summon the police tomorrow.'",
            "A trunk marked A.H. holds an almost empty foxglove bottle wrapped in a white serving glove. Nearby hangs a tailcoat missing a silver button.",
            "Near ten, I heard the familiar jingle of the butler's keys in the garden passage. The evening service had already finished.",
            "Twenty years I gave this house. He was going to ruin me over money he would never even have missed.",
            "Blackwood had discovered years of embezzlement. Hargrove poisoned him before the audit could lead to his arrest."
        ),
        SuspectId.MARCO, new Scenario(
            "A flour-dusted cuff thread",
            "White thread caught on the study desk is dusted with flour and smells of kitchen smoke. It matches the chef's jacket.",
            "Flat kitchen-clog prints lead from the foxglove bed to the study door. Flour is caught in one mark. They were made after the 9:45 rain.",
            "An unfinished letter: 'M.B. learned that I sold his family recipes under my name. He threatened me at dinner. Tomorrow I shall dismiss him.'",
            "A trunk marked M.B. holds an almost empty foxglove bottle in a flour-stained kitchen cloth. A family recipe is tucked beside it.",
            "At about ten, kitchen clogs clattered in the garden passage. Someone smelling of woodsmoke hurried towards the study.",
            "Those recipes were my mother's. He took our name and our work. Then he told me to be grateful I still had a kitchen.",
            "After Blackwood stole his family recipes and threatened dismissal, Marco laced the private brandy glass with foxglove."
        ),
        SuspectId.TOM, new Scenario(
            "A tuft of green wool",
            "Coarse green wool and fresh soil are caught on the study desk. The wool matches the gardener's old work coat.",
            "Heavy work-boot prints lead from the foxglove bed to the study door. The left heel leaves a gap matching the damage to the gardener's boots.",
            "An unfinished letter: 'T.R. refuses to leave the cottage. Forty years of service does not make it his property. Demolition begins at dawn.'",
            "A trunk marked T.R. contains an almost empty foxglove tincture bottle wrapped in green wool. The cork is stained with garden soil.",
            "At about ten, I heard heavy boots in the garden passage. An old green work coat disappeared towards the study.",
            "My wife planted the roses by that cottage. He was going to turn forty years of our lives into a carriage drive.",
            "Facing eviction and destruction of his lifelong home, Tom used his knowledge of poisonous plants to kill Blackwood."
        ),
        SuspectId.EVELYN, new Scenario(
            "A torn burgundy ribbon",
            "Burgundy silk is caught on the study desk. It matches the librarian's bookmark. The end is freshly torn rather than cut.",
            "Narrow square-buckled boot prints lead from the foxglove bed to the study door. They match the librarian's distinctive footwear.",
            "An unfinished letter: 'E.V. has sold first editions and replaced them with copies. I have the dealer's receipts. Tomorrow I shall expose her.'",
            "A trunk marked E.V. holds an almost empty foxglove bottle wrapped in a burgundy bookmark. A rare-book dealer's receipt lies underneath.",
            "Near ten, someone in a dark dress carried a book along the garden passage. A burgundy ribbon trailed between its pages.",
            "He never opened those books. Never understood them. I sold them to people who cared. He would have destroyed my life for it.",
            "Blackwood had uncovered Evelyn's rare-book fraud. She poisoned him to prevent exposure and protect her reputation."
        )
    );

    private static List<Room> createRooms(Scenario scenario) {
        return List.of(
            new Room(RoomId.STUDY, "The study",
                "A dying fire. An unfinished glass of brandy. Something near the desk does not belong.",
                List.of(
                    new SearchSpot("The writing desk", ""),
                    new SearchSpot("The fireplace", "Cold ash, an ordinary newspaper, and a theatre ticket dated last week. Nothing connects them to tonight."),
                    new SearchSpot("The window latch", "Locked from inside. Dust on the sill is undisturbed. Nobody entered this way.")
                ), 0, new Clue(RoomId.STUDY, scenario.traceTitle(), scenario.trace())),
            new Room(RoomId.KITCHEN, "The kitchen",
                "The air is warm. Copper pans hang above a sink of unwashed glassware.",
                List.of(
                    new SearchSpot("The iron stove", "Bread is cooling nearby. A kitchen knife bears only beetroot from dinner. No evidence here."),
                    new SearchSpot("The washbasin", ""),
                    new SearchSpot("The pantry", "Flour, herbs, and preserves are labelled and accounted for. No poison among the food.")
                ), 1, new Clue(RoomId.KITCHEN, "The poisoned glass",
                    "A mixing glass in the washbasin holds foxglove and brandy residue, matching Blackwood's drink in the study. The dinner glasses are clean. His drink was prepared separately, shortly before ten.")),
            new Room(RoomId.GARDEN, "The garden",
                "Rain has stopped. Poisonous foxgloves grow beside a path to the study door.",
                List.of(
                    new SearchSpot("The greenhouse", "The rusty door chain has not been disturbed. The orchids inside offer no clue."),
                    new SearchSpot("The stone fountain", "Rainwater and leaves. A tarnished coin has clearly lain at the bottom for months."),
                    new SearchSpot("The foxglove bed", "")
                ), 2, new Clue(RoomId.GARDEN, "Footprints in the rain", scenario.footprints())),
            new Room(RoomId.LIBRARY, "The library",
                "A candle burns beside an open correspondence book. Some secrets are not on the shelves.",
                List.of(
                    new SearchSpot("The reading table", ""),
                    new SearchSpot("The tall bookcase", "An empty shelf space is explained by a restoration entry in the register. Nothing suspicious."),
                    new SearchSpot("The display cabinet", "The medals and decorative dagger are behind an intact seal. It has not been opened.")
                ), 0, new Clue(RoomId.LIBRARY, "An unfinished letter", scenario.letter())),
            new Room(RoomId.QUARTERS, "Servants' quarters",
                "Narrow beds and faded wallpaper. Personal trunks bear their owners' initials.",
                List.of(
                    new SearchSpot("The washstand", "Clean water in a chipped basin. A dry, neatly folded shaving razor. Nothing unusual."),
                    new SearchSpot("The storage trunks", ""),
                    new SearchSpot("Under the beds", "Dust, a hairpin, and an affectionate letter from home dated three years ago. Not your lead.")
                ), 1, new Clue(RoomId.QUARTERS, "A hidden bottle", scenario.bottle()))
        );
    }

    private static final class CaseTimeout extends RuntimeException {}
    private static final class EndOfInput extends RuntimeException {}
    private static final class QuitGame extends RuntimeException {}
    private record InputLine(String text, boolean end) {}

    static final class ConsoleInput implements AutoCloseable {
        private final BlockingQueue<InputLine> lines = new LinkedBlockingQueue<>();
        private final Thread reader;

        ConsoleInput() {
            // A daemon reader lets the clock expire even while the terminal waits for Enter.
            reader = new Thread(() -> {
                BufferedReader input = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
                try {
                    String line;
                    while ((line = input.readLine()) != null) lines.put(new InputLine(line, false));
                } catch (IOException error) {
                    System.err.println("Unable to read terminal input: " + error.getMessage());
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                } finally {
                    lines.offer(new InputLine("", true));
                }
            }, "blackwood-console-input");
            reader.setDaemon(true);
            reader.start();
        }

        String read(String prompt, Game game) throws InterruptedException {
            System.out.print(prompt);
            System.out.flush();
            InputLine line;
            if (game != null && game.status() != Status.PAUSED) {
                if (game.finished()) throw new CaseTimeout();
                line = lines.poll(Math.max(1, game.timeLeftNanos()), TimeUnit.NANOSECONDS);
                game.checkTimeout();
                if (line == null || game.finished()) throw new CaseTimeout();
            } else {
                line = lines.take();
            }
            if (line.end()) throw new EndOfInput();
            String text = line.text().strip();
            if (text.equalsIgnoreCase("q")) throw new QuitGame();
            return text;
        }

        @Override
        public void close() { reader.interrupt(); }
    }

    private static int choose(ConsoleInput input, Game game, int maximum, String prompt)
            throws InterruptedException {
        while (true) {
            String text = input.read(prompt, game);
            try {
                int number = Integer.parseInt(text);
                if (number >= 0 && number <= maximum) return number;
            } catch (NumberFormatException ignored) {
                // Invalid input is a recoverable choice, not an exception that ends the case.
            }
            System.out.println("Enter a number from 0 to " + maximum + ", or q to quit.");
        }
    }

    private static String time(int seconds) {
        return String.format("%02d:%02d", seconds / 60, seconds % 60);
    }

    private static void heading(String text) {
        System.out.println("\n" + "-".repeat(68));
        System.out.println(text);
        System.out.println("-".repeat(68));
    }

    private static void play(Game game, ConsoleInput input) throws InterruptedException {
        try {
            while (!game.finished()) {
                heading("BLACKWOOD MANOR  |  " + time(game.secondsLeft()) + " remaining  |  "
                    + game.player().evidence().size() + "/5 clues");
                System.out.println("1. Search the manor\n2. Question the suspects\n3. Read your clue diary\n"
                    + "4. Write a note\n5. Make an accusation\n6. How to play\n7. Pause\n0. Return to this menu\nq. Quit");
                int choice = choose(input, game, 7, "\nYour choice: ");
                try {
                    switch (choice) {
                        case 1 -> search(game, input);
                        case 2 -> interrogate(game, input);
                        case 3 -> diary(game);
                        case 4 -> {
                            String note = input.read("Your note (blank cancels): ", game);
                            if (!note.isBlank()) {
                                game.writeNotes(game.player().notes() + (game.player().notes().isEmpty() ? "" : "\n") + note);
                                System.out.println("Note recorded in your diary (maximum 2000 characters). ");
                            }
                        }
                        case 5 -> accuse(game, input);
                        case 6 -> {
                            game.pause();
                            instructions();
                            input.read("\nThe clock is paused. Press Enter to resume: ", null);
                            game.resume();
                        }
                        case 7 -> {
                            game.pause();
                            input.read("Paused at " + time(game.secondsLeft()) + ". Press Enter to resume: ", null);
                            game.resume();
                        }
                        default -> { }
                    }
                } catch (IllegalArgumentException | IllegalStateException error) {
                    System.out.println(error.getMessage());
                }
            }
        } catch (CaseTimeout ignored) {
            game.checkTimeout();
            System.out.println("\nThe clock has run out.");
        }
    }

    private static void search(Game game, ConsoleInput input) throws InterruptedException {
        while (!game.finished()) {
            heading("EXPLORE THE MANOR");
            for (Room room : game.rooms()) {
                System.out.printf("%d. %-22s %s%n", room.id().ordinal() + 1, room.name(),
                    game.player().hasEvidence(room.id()) ? "[evidence collected]" : "[one clue hidden]");
            }
            System.out.println("0. Back");
            int roomChoice = choose(input, game, 5, "Choose a room: ");
            if (roomChoice == 0) return;
            Room room = game.rooms().get(roomChoice - 1);
            heading(room.name());
            System.out.println(room.inspect());
            boolean inRoom = true;
            while (inRoom && !game.finished()) {
                for (int index = 0; index < room.spots().size(); index++) {
                    System.out.println((index + 1) + ". " + room.spots().get(index).name());
                }
                System.out.println("0. Choose another room");
                int spot = choose(input, game, 3, "Where will you look? ");
                if (spot == 0) break;
                SearchResult result = game.search(room.id(), spot - 1);
                if (result.foundEvidence()) {
                    heading("EVIDENCE: " + result.clue().title());
                    System.out.println(result.description());
                    if (game.player().hasEvidence(room.id())) {
                        System.out.println("Already in your clue diary.");
                    } else {
                        String collect = input.read("Collect evidence? [Y/n]: ", game);
                        if (!collect.equalsIgnoreCase("n")) {
                            game.collect(room.id());
                            System.out.println("Evidence recorded. " + game.player().evidence().size() + "/5 clues.");
                            if (game.canAccuse()) System.out.println("All five clues secured. The final accusation is unlocked.");
                        }
                    }
                    inRoom = false;
                } else {
                    System.out.println("\n" + result.description() + "\nNo evidence here. Keep looking.\n");
                }
            }
        }
    }

    private static void interrogate(Game game, ConsoleInput input) throws InterruptedException {
        while (!game.finished()) {
            heading("QUESTION THE SUSPECTS");
            for (SuspectId id : SuspectId.values()) {
                Profile profile = PROFILES.get(id);
                long asked = game.player().statements().stream().filter(s -> s.suspect() == id).count();
                System.out.printf("%d. %s, %s [%d/3 questions]%n", id.ordinal() + 1, profile.name(), profile.role(), asked);
            }
            System.out.println("0. Back");
            int selected = choose(input, game, 5, "Who will you question? ");
            if (selected == 0) return;
            SuspectId id = SuspectId.values()[selected - 1];
            Suspect suspect = game.suspect(id);
            heading(suspect.name() + " / " + suspect.profile().role());
            System.out.println(suspect.profile().detail());
            System.out.println("\n\"" + suspect.introduce() + "\"\n");
            while (!game.finished()) {
                for (Question question : Question.values()) {
                    System.out.println((question.ordinal() + 1) + ". " + question.text());
                }
                System.out.println("0. Question someone else");
                int question = choose(input, game, 3, "Your question: ");
                if (question == 0) break;
                Statement answer = game.question(id, Question.values()[question - 1]);
                System.out.println("\n\"" + answer.answer() + "\"\n[Statement saved to your diary.]\n");
            }
        }
    }

    private static void diary(Game game) {
        heading("YOUR CLUE DIARY");
        for (Room room : game.rooms()) {
            if (game.player().hasEvidence(room.id())) {
                System.out.println("\n[" + room.name() + "] " + room.clue.title());
                System.out.println(room.clue.inspect());
            } else System.out.println("\n[" + room.name() + "] Evidence not yet discovered.");
        }
        heading("RECORDED STATEMENTS");
        if (game.player().statements().isEmpty()) System.out.println("You have not questioned anyone yet.");
        for (Statement statement : game.player().statements()) {
            System.out.println("\n" + PROFILES.get(statement.suspect()).fullName() + " / " + statement.question().text());
            System.out.println("\"" + statement.answer() + "\"");
        }
        heading("YOUR WORKING THEORY");
        System.out.println(game.player().notes().isBlank() ? "No notes yet." : game.player().notes());
    }

    private static void accuse(Game game, ConsoleInput input) throws InterruptedException {
        if (!game.canAccuse()) {
            System.out.println("The verdict is locked. Collect all five clues first ("
                + game.player().evidence().size() + "/5 collected).");
            return;
        }
        heading("THE VERDICT AWAITS");
        System.out.println("One accusation. No second chances.");
        for (SuspectId id : SuspectId.values()) {
            System.out.println((id.ordinal() + 1) + ". " + PROFILES.get(id).fullName());
        }
        System.out.println("0. Review the evidence first");
        int choice = choose(input, game, 5, "Who murdered Lord Blackwood? ");
        if (choice == 0) return;
        SuspectId id = SuspectId.values()[choice - 1];
        String confirmation = input.read("Accuse " + PROFILES.get(id).fullName() + "? Type YES to confirm: ", game);
        if (confirmation.equalsIgnoreCase("yes")) game.accuse(id);
        else System.out.println("Accusation cancelled. The investigation continues.");
    }

    private static void reveal(Game game) {
        heading(game.status() == Status.WON ? "CASE CLOSED: JUSTICE SERVED" :
            game.status() == Status.EXPIRED ? "TIME EXPIRED: THE TRAIL HAS GONE COLD" : "WRONG ACCUSATION: THE KILLER ESCAPED");
        SuspectId culprit = game.revealCulprit();
        Scenario scenario = SCENARIOS.get(culprit);
        if (game.status() == Status.LOST) {
            System.out.println("You accused " + PROFILES.get(game.accused).fullName() + ", an innocent person.");
        }
        System.out.println("The murderer was " + PROFILES.get(culprit).fullName() + ".\n");
        System.out.println("\"" + scenario.confession() + "\"\n");
        System.out.println(scenario.motive());
        System.out.println("The murderer picked foxglove, poisoned the private brandy glass, and used the study's garden door.");
        System.out.println("Their claim that the garden door stayed locked was a lie.");
        System.out.printf("%nScore: %d | Time taken: %s | Evidence: %d/5%n", game.score(),
            time(300 - game.secondsLeft()), game.player().evidence().size());
        heading("THE COMPLETE EVIDENCE TRAIL");
        for (Room room : game.rooms()) {
            System.out.println("\n" + room.clue.title() + " (" + room.name() + ")");
            System.out.println(room.clue.inspect());
        }
    }

    private static void instructions() {
        heading("A DETECTIVE'S FIELD GUIDE");
        System.out.println("1. Search all five rooms. Each has three places to inspect and one real clue.");
        System.out.println("2. Question five suspects. Ask about alibis, motives, and unusual events.");
        System.out.println("3. Compare physical evidence with the statements in your diary. The killer lies.");
        System.out.println("4. Collect all FIVE clues to unlock the final accusation. You get ONE chance.");
        System.out.println("5. Reach a verdict within five minutes. Pause or open this guide to stop the clock.");
        System.out.println("Correct verdict: 500 points + 2 per second remaining + 10 per unique question.");
        System.out.println("Each replay changes the culprit and the matching evidence. Type q to quit.");
    }

    private static void explainOop() {
        heading("FIVE OBJECT-ORIENTED PROGRAMMING CONCEPTS");
        System.out.println("ENCAPSULATION: Player keeps evidence, statements, and notes private. Getters return immutable copies.");
        System.out.println("INHERITANCE: Player and Suspect extend Person and reuse its protected construction and name getter.");
        System.out.println("POLYMORPHISM: Game calls Suspect.answer(). TruthfulSuspect and LyingSuspect behave differently.");
        System.out.println("ABSTRACTION: Person/Suspect declare abstract operations. Inspectable hides how rooms and clues work.");
        System.out.println("COMPOSITION: Game contains its Player, five Rooms with Clues, and five Suspect objects.");
    }

    private static void check(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }

    private static void expectRejection(Runnable action, String message) {
        boolean rejected = false;
        try { action.run(); }
        catch (IllegalStateException | IllegalArgumentException expected) { rejected = true; }
        check(rejected, message);
    }

    private static void gatherAll(Game game) {
        for (Room room : game.rooms()) {
            for (int spot = 0; spot < room.spots().size(); spot++) {
                SearchResult result = game.search(room.id(), spot);
                if (result.foundEvidence()) {
                    game.collect(room.id());
                    game.collect(room.id());
                }
            }
        }
    }

    private static void selfTest() {
        for (SuspectId culprit : SuspectId.values()) {
            long[] now = {0};
            Game game = new Game("Test Detective", culprit, () -> now[0]);
            check(game.secondsLeft() == 300, "A game starts with five minutes.");
            check(!game.canAccuse(), "Accusation begins locked.");
            expectRejection(() -> game.accuse(culprit), "Early accusations must be rejected.");
            expectRejection(() -> game.collect(RoomId.STUDY), "Unsearched evidence cannot be collected.");
            expectRejection(() -> game.search(RoomId.STUDY, 99), "Invalid search targets are rejected.");
            gatherAll(game);
            check(game.player().evidence().size() == 5, "Evidence collection is duplicate-safe.");
            check(game.canAccuse(), "Exactly five clues unlock the verdict.");
            for (SuspectId id : SuspectId.values()) {
                for (Question question : Question.values()) {
                    Statement first = game.question(id, question);
                    Statement second = game.question(id, question);
                    check(first.equals(second), "Repeated questions must be consistent.");
                    if (id == culprit) check(first.answer().equals(PROFILES.get(id).lies().get(question)),
                        "The guilty suspect must use deceptive answers.");
                    else if (question == Question.ALIBI) check(first.answer().equals(PROFILES.get(id).alibi()),
                        "An innocent alibi must be truthful.");
                }
            }
            check(game.player().statements().size() == 15, "Repeated questions must not inflate score.");
            now[0] = TimeUnit.SECONDS.toNanos(40);
            game.pause();
            now[0] += TimeUnit.HOURS.toNanos(2);
            check(game.secondsLeft() == 260, "Paused time must not count down.");
            expectRejection(() -> game.question(culprit, Question.ALIBI), "Cannot investigate while paused.");
            game.resume();
            check(game.secondsLeft() == 260, "Resume preserves time.");
            game.writeNotes("The initials match.");
            check(game.player().notes().equals("The initials match."), "Notes must be retained.");
            game.accuse(culprit);
            check(game.status() == Status.WON, "Correct accusation must win.");
            check(game.score() == 500 + 520 + 150, "Scoring must match the rules.");
            check(game.revealCulprit() == culprit, "The final reveal must match the case.");
            expectRejection(() -> game.accuse(culprit), "Only one accusation is permitted.");

            Game wrong = new Game("Test", culprit, () -> 0L);
            gatherAll(wrong);
            wrong.accuse(SuspectId.values()[(culprit.ordinal() + 1) % 5]);
            check(wrong.status() == Status.LOST && wrong.score() == 0, "Wrong accusations must lose.");

            long[] timer = {0};
            Game expired = new Game("Test", culprit, () -> timer[0]);
            timer[0] = FIVE_MINUTES;
            check(expired.status() == Status.EXPIRED, "The case expires exactly at five minutes.");
            check(expired.score() == 0 && expired.secondsLeft() == 0, "Expired cases have no score or remaining time.");
            expectRejection(() -> expired.search(RoomId.STUDY, 0), "Expired cases reject actions.");
            for (int repeat = 0; repeat < 20; repeat++) {
                Game next = Game.start("Test", culprit);
                check(next.culprit != culprit, "A replay must use a different culprit.");
            }
        }
        System.out.println("All self-tests passed for all five culprit scenarios.");
    }

    public static void main(String[] args) {
        if (args.length > 0 && args[0].equals("--self-test")) { selfTest(); return; }
        if (args.length > 0 && args[0].equals("--oop")) { explainOop(); return; }
        heading("MURDER AT BLACKWOOD MANOR");
        System.out.println("Five suspects. A house full of secrets. One chance to uncover the truth.");
        System.out.println("A five-minute mystery for Java 17+. Type q at any prompt to quit.");
        try (ConsoleInput input = new ConsoleInput()) {
            String name = input.read("\nYour name, detective (optional): ", null);
            SuspectId previous = null;
            while (true) {
                heading("YOUR CASE BRIEFING");
                System.out.println("At a quarter past ten, Lord Blackwood was found dead in his study.");
                System.out.println("His brandy was poisoned. The gates are locked. Five people remain.");
                System.out.println("Gather all five clues, compare their stories, and make one final accusation.");
                input.read("\nPress Enter to take the case and start the five-minute clock: ", null);
                Game game = Game.start(name, previous);
                play(game, input);
                reveal(game);
                previous = game.revealCulprit();
                String again = input.read("\nInvestigate a new case with a different culprit? [y/N]: ", null);
                if (!again.equalsIgnoreCase("y")) break;
            }
            System.out.println("\nUntil the next mystery, detective.");
        } catch (EndOfInput | QuitGame ignored) {
            System.out.println("\nThe manor will be waiting. Goodbye, detective.");
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            System.out.println("\nInvestigation interrupted.");
        }
    }
}