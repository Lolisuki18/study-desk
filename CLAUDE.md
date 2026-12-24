# Personal Study Hub – Guide for the AI Coding Agent

Local-only study app (React + TS + Tailwind v4 + IndexedDB). No backend.
**You** (the agent) prepare content; the app only studies / reviews / tracks progress. The learner can also upload their own deck
JSON (page `/import`, kept in localStorage): the sample library there is `src/services/templates/examples.ts` (one sample per content
type, covered by `examples.test.ts`). Uploaded decks are checked by the same `validateCollection`; their `id` must be a lowercase
hyphenated slug and must not reuse a bundled collection id.

## Add a collection (the whole workflow)
1. Read the source the user gives you (put a copy in `docs/`). Identify subject + content type.
2. Create ONE JSON file: `src/data/collections/<subject-folder>/<name>.json` (any new file under
   `src/data/collections/**` is auto-loaded; no code change needed).
3. Run `npm test` (validates every bundled collection) and `npm run build`.
4. Open `npm run dev` → Settings → "Trạng thái nạp dữ liệu" must show the file with a green tick; check it in Collections, Flashcards, Quiz.

For bulk conversions write a small script in `scripts/` (see `scripts/import-history-md.mjs`) instead of hand-typing.

## Collection schema (`src/types/index.ts`, validated in `src/utils/validate.ts`)
```jsonc
{ "id": "unique-slug", "title": "...", "subject": "...", "description": "...",
  "contentType": "vocabulary | multiple-choice | true-false | theory | programming | mixed",
  "source": { "document": "..." },
  "items": [ { "id": "stable-id", "type": "<one of the types>", "content": { ... },
               "source": { "ref": "Câu 12" },            // optional: where it came from
               "enrichment": { "text": "...", "confidence": "verified|uncertain", "reference": "..." } } ] }
```
Content profiles:
- `vocabulary`: term, meaning, pronunciation?, partOfSpeech?, example?, translation?, collocations?[], synonyms?[]
- `multiple-choice`: question, options[{key,text}], answer (an option key, or several keys like "AB" for select-all-that-apply), explanation?
- `true-false`: statement, answer (boolean), explanation?
- `theory`: concept, definition, points?[], explanation?
- `programming`: concept, definition, code?, language?, explanation?, application?

Quiz types are derived automatically (MC items → MC; vocabulary with examples → fill-in-the-blank; ≥4 term/definition items → matching, short answer, T/F...). Don't hand-write quiz types.

## Archived subjects (not in the app)
The app ships English only. The MLN131, VNR202, HCM202, ITE302c, MLN111 and MLN122 decks were taken out and live in `collections-archive/` (local, git-ignored).
Every import script below reads and writes that folder, never `src/data/collections`. To bring a deck back, copy its file into
`src/data/collections/<subject>/`. `src/data/answer-conflicts.json` is still read by the app: it applies when an archived deck is uploaded or restored.

## Extra question banks (archived subjects)
`scripts/import-quiz-bank.mjs` builds the MLN131 / VNR202 banks from `docs/source-bank-*.json`; textbook cross-check notes come from
`docs/enrichment-bank-*.json`. Report and method: `docs/doi-chieu-giao-trinh.md`. `scripts/crosscheck.mjs` is a triage tool, not proof.
`npm run import:mln131-full` rebuilds `collections-archive/cnxhkh/mln131-full.json` from `docs/source-mln131-full.json`: all 360 questions, as the learner
asked, although ~310 of them also exist in the other CNXHKH collections (a deliberate exception to "don't duplicate"). It also writes
the overlap / answer-conflict report `docs/mln131-full-doi-chieu.md`. Item ids are the position in the source file, so keep the source
order when updating it. The collection is marked `"standalone": true`: such a deck is studied on its own and is left out of the
subject-wide mock exam (`/exam`) and the readiness estimate (`examCollections` in `src/data/index.ts`); it still counts everywhere else.

Repairs to community banks (never edit `docs/source-*.json`): `scripts/lib/clean-text.mjs` fixes copy/OCR damage while importing
(VNR202 bank + VNR202 Full + MLN131 Full; changes listed in `docs/*-text-cleanup.md`); `docs/question-fixes-*.json` hold hand-made fixes
(lost stems, answer corrections) with a reason and `confidence`. New subjects from the FPT quiz site: `npm run import:fpt-banks`
(HCM202, ITE302c, MLN111, MLN122). `npm run import:vnr202-full` / `import:mln131-full` rebuild the two Full decks.

## Rules
- NEVER silently change original questions/answers. Copy verbatim; keep source wording.
- NEVER invent facts/explanations. Researched extras go in `enrichment` (never in `content`), flagged `uncertain` if unsure.
  If the source has no explanation, leave `explanation` out (the UI says so).
- Item `id`s must be **stable**. Progress is stored in IndexedDB keyed by `collectionId::itemId`, separate from content.
  Editing text / adding items keeps progress; renaming an `id` or collection `id` orphans it. Never rename ids on update.
- Don't duplicate an existing collection (check `src/data/collections/` first). Don't touch other collections when adding one.
- If you suspect an error in the source (e.g. a wrong answer key), keep it as-is and tell the user.

## Progress / SRS
`src/services/review/srs.ts`: Leitner boxes 1–5 (1,3,7,14,30 days). Correct → up a box; wrong → box 1 and due now.
Flashcards are self-rated in 4 grades: Quên (= wrong) · Khó (same box, half interval) · Được (+1 box) · Dễ (+2 boxes).
Mastered = known and box ≥ 2 (two correct rounds in a row). A card is due again when its interval passes, mastered or not.
Personal notes (`notes` store) are keyed like progress and never written into collection content.
Backup/restore of progress + notes: Settings → Export / Restore, or automatic backup to a chosen file (Chrome/Edge only).

## Features beyond flashcards / quiz
Mock exam per subject (`/exam`, chapters mixed in proportion; chapter = "Chương N" in the collection title, see
`src/services/quiz/exam.ts`) · wrong-answer notebook (`/mistakes`) · global search (`/search`, `src/utils/search.ts`) ·
daily goal, streak, heatmap, due forecast, estimated study time (`src/services/stats.ts`) ·
"Học hôm nay" (`/today`, `src/services/review/today.ts`: due → wrong → new cards up to the daily goal; new ones come first from the deck in `settings.newFrom`, chosen with `dashboard/NewFromSelect.tsx`) ·
learn-until-known in `FlashcardSession` (a wrong card is re-queued 3 cards later; a repeat only earns the `hard` grade) ·
exam readiness estimate (`src/services/readiness.ts`; the recall figures per box are assumptions, keep the on-screen caveat) ·
Pomodoro (`src/services/pomodoro.ts`, state + log in localStorage) · print sheet on `/mistakes` (`print:` classes).
Zen / focus mode: one shared state in `src/utils/zen.ts`, read with `useZen()` (never a local copy; Z toggles it, Esc leaves it).
Cram list (`CramView`, `src/utils/preview.ts`): key cards by `collectionId::itemId`, item ids repeat between collections.
React: keep every hook above any early `return` in a component (an early return before a later hook blanks the whole app).
Paste importer (`/import`, `src/services/templates/rawParser.ts`): it must never guess an answer. Markers are read only at the start of a
line; a question with no readable answer is skipped with a warning. Survival rules live in `src/services/survival.ts` (exact answer sets,
combo points, one question per text); its answers go through `record()` like a quiz. Highlights (`src/services/storage/highlights.ts`):
character ranges per field (`#q` question, `#e` explanation). The backup file also carries highlights, uploaded decks and the Survival record.

## Dark theme
`html.dark` (set by `src/services/theme.ts`) remaps the palette variables at the end of `src/index.css`; components keep their
light classes. When adding a new colour shade, check it in dark mode and add it to that block if it reads badly.
Design tokens come from the Stitch export (`personal_study_hub_design_system.md`): `@theme` in `index.css` holds `bg / card / surface-low /
surface-hover / ink / muted / line / primary` (+ the indigo scale, whose 600 is the design's #3525CD), `html.dark` overrides them and remaps
`slate-600..950` to deep slate-blue. Prefer these tokens (`bg-card`, `text-muted`, `border-line`, `text-primary`) over `x dark:y` pairs in new code.
Inter / Spline Sans Mono are self-hosted through `@fontsource*` so the PWA works offline.
Switching theme at runtime must go through `applyTheme(theme, { animate: true })`: it cross-fades the whole page (View Transitions,
with a CSS fallback) so surfaces change together; startup calls omit `animate`.

## PWA / offline
`public/manifest.webmanifest` + icons (`node scripts/make-icons.mjs` regenerates the PNGs). `vite build` writes `dist/sw.js`
from `scripts/sw-template.js` (plugin in `vite.config.ts`); it precaches every built file. The service worker is registered
only in production builds, so test offline with `npm run build && npm run preview`, not `npm run dev`.

## Layout
`src/data` loader + collections · `src/services/{storage,review,quiz}`, `src/services/stats.ts` · `src/features/learning` progress store ·
`src/components/{layout,flashcards,quiz,dashboard,ui}` · `src/pages` routes · `src/types`, `src/utils`.
Big screens are split into a thin shell plus parts: flashcards = `FlashcardSession` + `SessionParts` / `SessionDialogs` / `sessionHelpers` / `useFlashcardPrefs` / `useFlashcardInput` (card drag + hotkeys);
card faces = `CardContent` + `VocabCard` + `cardShared`; quiz = `QuizRunner` + `quizParts` / `QuizResults`; `/import` = `ImportPage` + `src/pages/import/`
(`useImportState` holds the state, one file per tab). Exam-date quotas: `src/services/examPlan.ts` (Dashboard `ExamPlan` and `/today`); backup nudge rules: `services/storage/backupStatus.ts`.
Behaviour tests (`FlashcardSession.test.tsx`, `QuizRunner.test.tsx`, `useCardDrag.test.tsx`) use made-up decks; give each test its own collection id because fake-indexeddb persists inside a file,
and call `cleanup` in `afterEach` (no vitest globals, so Testing Library does not do it itself; skipping it caused a CI-only `window is not defined` error).

## Commands
`npm run dev` · `npm test` · `npm run build` · `npm run preview` (serve the built app, with offline support) · `npm run import:cnxhkh` / `npm run import:history` (archived subjects, see above;
NOTE: they overwrite the files in `collections-archive/`).

## Study aids added in the UX round
- Exam-date quotas: `services/examPlan.ts` (`buildExamPlan`, `suggestDailyGoal`), hook `components/dashboard/useExamRows.ts`; `/today` shows them and the cards falling due in 2 days.
- Readiness trend: `services/readinessHistory.ts` keeps one score per subject per day in localStorage (`psh.readiness.history`); the arrow compares with ~a week ago and is hidden until a point at least 3 days old exists.
- Confusable pairs (`/confusing`, `services/confusables.ts`): wording-only comparison (thresholds were tuned on the real banks: 0.3 / 3 shared words / 4 words); it never says which answer is right.
- Weakness by question type and time of day: `services/weakness.ts` (shown on `/statistics`; needs 10 answers per bucket).
- Custom mock exam settings per subject are remembered (`services/quiz/examCustom.ts`, `psh.exam.custom`).
- Multi-device backup through one file in OneDrive / Google Drive: `autoBackup.ts` refuses to overwrite a file that another device saved later (`remoteIsNewer`) and asks to merge (`backupMerge.ts`, nothing is deleted, newer record wins) or keep this device.
- Scheduler: Settings `scheduler` = `leitner` (default) or `fsrs` (`services/review/fsrs.ts`, FSRS-5 default weights, not fitted to the learner). The Leitner box still moves under both, so "mastered" is unchanged; FSRS only changes `nextReview` and adds `stability` / `difficulty` to a record. The "Leitner box" wording on screen is then only approximate.
- Modal keeps focus inside and gives it back; lazy pages show `PageSkeleton` (keep its hidden "Đang tải trang…" text, the smoke test waits for it to go away).
- Contrast was measured in a real browser (canvas colour conversion, WCAG AA); keep small grey text at `text-slate-500` (light) / `text-slate-400` (dark) or darker.

## Safety nets, sharing and storage (added later)
- `npm run lint` (eslint, `react-hooks/rules-of-hooks` is an error). `src/smoke.test.tsx` renders every route in jsdom; add a route there when you add a page.
  `ErrorBoundary` (Layout, keyed by pathname, and an outer fatal one in `main.tsx`) shows a recovery screen instead of a blank page.
- Twin questions (`src/services/twins.ts`): same folded question + same correct answer texts share progress; `record()` expands to twins.
  Settings has a one-off sync button. Drill weak chapters: `/drill?subject=&chapter=` (`src/services/drill.ts`), linked from the readiness card.
- Leech = `isLeech` in `srs.ts` (>=4 wrong and wrong >= right); category "leech" in `/review`.
- Answer conflicts: `npm run import:mln131-full` also writes `src/data/answer-conflicts.json`; `conflictFor` + `AnswerNote` show it; the learner's
  own "doubtful" flags live in localStorage (`psh.answer_flags`, in the backup file).
- Feedback page `/feedback`; the email and Telegram addresses are in `src/config.ts`.
- Pages are `React.lazy` (Dashboard eager); `manualChunks` in `vite.config.ts`; the service worker reuses hashed `/assets/` files of older caches.
- Storage: `services/storage/persistence.ts` (persist request, usage); write failures go through `reportStorageError` (`storage/errors.ts`) to a toast
  (`StorageErrorWatcher`); `addCustomCollection` returns `ok:false` when localStorage refuses.
- English voice: all speech goes through `utils/speech.ts`; it uses the optional Kokoro model (`services/tts/`, WebGPU, ~310 MB, downloaded on request via `ui/VoiceDownload.tsx`, or after a yes on entering the listening room, `english/VoiceGate.tsx`, which asks once; no model is ever downloaded without asking) when loaded,
  else the browser voice. Its worker + WebAssembly files are left out of the precache and cached on first use (`VOICE_FILE` in `vite.config.ts`, `kokoro-app` cache in `sw-template.js`).
  Long passages use `useSpokenText` + `ui/SpokenText.tsx` (sentence highlight, click to read from there); dialogues use `speakEnglishParts` with `second: true`; `prefetchEnglish` prepares the next word.
  The model is downloaded in 16 MB parts so it can be paused and continued (`tts/modelCache.ts`); selectable voices are listed in `tts/protocol.ts`.
- Browser voice (`findBestVoice`): chosen by language first (Edge lists "Welsh (United Kingdom)" before the English ones), then Edge's "Natural" voices, which need the network and send the text to Microsoft; offline, or when such a voice fails, a voice on the computer reads instead. The second person of a dialogue gets the other gender (`otherVoice`, known names only; unknown voices read both).
  The learner can pick another one in Settings (`ui/BrowserVoices.tsx`, `psh.browser_voices`, per device, not in the backup). Texts in two languages go through `speakSequence`; a card side is `getSpeech` (`sessionHelpers`).
- Hands-free listening ("Nghe rảnh tay", `handsFree` in `FlashcardSession`): reads both sides and moves on, keeps the screen on (`utils/useWakeLock.ts`) and records nothing on purpose: hearing a card is not answering it. Reading speed of passages: `SpokenSpeed` (`psh.speech_speed`); the short test keeps one fixed speed.
- Speech to text (`services/stt/`, Whisper base.en q8 on WebAssembly, pinned revision, cache `whisper-model`, flag `psh.whisper`): `english/Transcript.tsx`, under every `VoiceRecorder`. It must ask with a dialog before the first download, also when the browser has dropped a file (`whisperHere`); it is a transcript, never a mark. A long recording is cut at the speaker's pauses (`pieces.ts`; the library's overlapping chunks lost sentences); silent pieces are not sent to the model (it would make up a sentence). `AskAiReview` gets the text through `heard` and keeps words the learner typed. The engine files are shared with Kokoro (`kokoro-app` cache).
- Uploaded listening lessons (`services/english/listeningLessons.ts`, localStorage `psh.listening_lessons`, in the backup file): JSON `{ title, accent?, id?, form: [{ label, spokenText, answer, question?, context?, tip? }], long: [{ title, kind?, lines: [{ text, second? }], questions: [{ statement, options+correct | answers, quote, explanation? }] }], dictation: [{ text, title?, translation?, keyFocus? }] }`, uploaded on `/import` (the upload tab recognises the format) or in the listening room (`english/LessonBar.tsx`); text only, read by the app voice.
- Restoring a backup writes the uploaded decks first and stops before touching anything else when they do not fit; a `localStorage` write of something the learner made must end in `reportStorageError` (or a returned `false` that is shown), never an empty `catch`.
- CSS outside a layer beats every Tailwind utility: put element rules in `@layer base` (a bare `touch-action` once disabled swiping on the flashcard). Swipes must be tested with emulated touch, not the mouse.
- Backup `extras` (`services/storage/extras.ts`): settings, stars, mistake reasons, drafts and other small localStorage entries travel as raw strings. A new learner-made key must be added there (and call `extrasChanged()` after a write).
- `autoBackup.ts`: `enableAutoBackup` creates a file (the save dialog empties an existing one); an existing file goes through `connectAutoBackup`, which only ever offers a merge.
- Any module that caches a localStorage list in memory must drop it with `onOtherTab(key, …)` (`storage/otherTab.ts`), or a second tab's changes get overwritten.
- `QuizRunner` saves an exam in progress to `psh.exam.draft` (`services/quiz/examDraft.ts`, continued from `/exam`) and commits checked practice questions on leave. `isDue` works by calendar day, like the forecast.
- Until 24/12/2026 the last question of a practice quiz was recorded twice (`committed` in `QuizRunner` must stay a ref). `services/review/doubles.ts` finds and undoes those answers; the card in Settings shows only when some are found.
- Streak (`streaks` in `services/stats.ts`): every 7 studied days earn a rest day (at most 2 kept) that covers a missed day; derived from the activity log, nothing is stored. Badges (`services/badges.ts`): three tiers, reachable with the bundled decks, the tier reached is kept in `psh.badges`; `BadgeWatcher` (Layout) announces a new one. No XP, coins or leaderboard on purpose: they reward clicking fast and spoil the review schedule.
- `record()` returns a function that takes the answer back (false when the card was answered again since). `FlashcardSession` keeps them with the screen state (`undos`): "Hoàn tác" by the progress bar, Ctrl+Z, also on the closing screen. `ui/DaySummary.tsx` (goal, streak, new badges) closes both a card session and a quiz; pass `exitLabel` to `QuizRunner` when `onExit` returns to another page than the quiz setup.
- A multiple-choice flashcard records its choice at once (the learner may leave without rating); the rating then replaces a right choice and never adds a second answer, and a wrong choice stays wrong.
- A failed load shows `features/learning/LoadError.tsx`; continuing from there makes every write fail on purpose (`db.refuseWrites`), so real progress is not replaced.
- English page: `SECTIONS` in `EnglishPage.tsx` groups the tabs. Dictation and the 60 s sprint `record()` the first try of a word; listening questions are not cards, so they are logged with kind `listening`; wrong ones are scheduled in `services/english/listeningReview.ts` (`psh.listening_review`, Leitner days, a copy of the question; opened from the lesson list or `/today`).
- Uploaded reading / speaking / writing tasks: `services/english/englishTasks.ts` (`psh.english_tasks`; `skill` picks the room, the title identifies a task; `parseTask` checks, `toPassage` / `toPart1` / `toCueCard` / `toWritingPrompt` adapt to the rooms). A reading question is TRUE / FALSE / NOT GIVEN by default, multiple choice with `options`, a gap (`___`) with `answers`; `isReadingCorrect` marks all three. Samples and the prompts for ChatGPT / Claude: `englishFiles.ts` (a format change must update sample, prompt rules and the guide in `TemplatesTab`). Upload bar: `english/JsonBar.tsx` (shared by `LessonBar` and `TaskBar`).
- New small localStorage lists: use `services/storage/localStore.ts` (cache, other tabs, backup event) and add the key to `extras.ts`. Shadowing text: `psh.shadow_text`.
- Word book (`services/english/myWords.ts`): an ordinary uploaded deck with the fixed id `so-tu-cua-toi`; item id = the word. `backupMerge` merges it word by word. Selecting English text inside `WordPicker` (English page) offers "Lưu từ"; the learner writes the meaning.
- Reading, speaking and writing are logged with their own activity kinds (goal and streak only). Wrong reading answers: `readingReview.ts` (`psh.reading_review`, keyed by passage + question text; `psh.reading_scores` = last score); `wrongReview.ts` is the schedule shared with listening. Speaking / writing are left out of accuracy figures.
- The open room of the English page is in the address (`/english?tab=reading`); link to it that way, with `lessonId` / `taskId` / `review` in the route state.
- `VoiceRecorder` keeps a recording in memory only. The target band (`getIeltsTargetBand`) goes into the AI prompts.
- The open exercise is in the address too (`bai=`, via `english/useReportOpen.ts`; speaking stores `tab|id`). Flashcard options live under "Tuỳ chọn" in `SessionToolbar`; add a new one there with a visible name, not as another icon.
- `FirstSteps` (Dashboard) shows until the first answer. `SkillCards` + `services/skillStats.ts`: English skills, last 7 days against the 7 before. `SkillMistakes` lists wrong listening / reading questions on `/mistakes`.
- Reading questions are drawn by one component, `english/ReadingQuestionCard.tsx` (reading room, bilingual passages, short test); answers are logged through `useRecordReading`. More bundled passages: `services/english/readingPassages.ts` (facts looked up first; `bundledExercises.test.ts` finds every quote in its text). The bilingual passages are also ordinary exercises (`BILINGUAL_PASSAGES` in `BUNDLED_PASSAGES`), so they are listed in the reading room and share the review schedule.
- Unfinished reading answers: `services/english/readingDrafts.ts` (`psh.reading_drafts`), dropped on hand-in, not used in review rounds. `utils/useCountdown.ts` runs against the real clock (use it for every countdown: a plain one-second counter runs slow in a background tab); in the reading room it only warns, in the short test it hands in.
- Short Listening + Reading test on `/exam` (English only): `IeltsMiniTest` + `services/english/miniTest.ts`, 5 form questions heard once and 2 passages, history under the id `english-mini-test`. No band is shown: too few questions. An unfinished one is kept in `psh.mini_test.draft` (this device only, like `psh.exam.draft`) and continued from `/exam`; exercises never done, then those done longest ago (read from the activity log), are picked first.
- Do not name a Cambridge book or test as a source unless the learner supplied it; the bundled exercises say "Bài luyện theo dạng IELTS". Same for dictionaries and word lists: name one only if the fact was looked up there (the English decks cite Wiktionary, the AWL and the ACL after such a check); writing advice carries `uncertain` and no reference. No band score, exam frequency or "forecast" label on bundled content either: nothing backs them (the learner's own target band is fine).
- The Telegram QR (`src/assets/telegram-qr.svg`, opened from the sidebar footer) is a static image of `TELEGRAM_URL`.
- Dictionary (`services/english/dictionary.ts`): the built-in entries plus every word of the English decks and the word book, read at each search; the first entry of a word wins.
- `english/AskAiReview.tsx` (writing, speaking) only copies the task + answer + criteria (`reviewPrompt` in `englishFiles.ts`) for an AI the learner uses elsewhere. The app has no AI marking, no API key and sends nothing: button and dialog must keep saying so.
- Writing: bundled prompts are split between `writingLab.ts` and `writingMore.ts`; every bundled Task 1 (also in the essay bank) needs a `chart` whose figures agree with the sample, drawn by `english/TaskChart.tsx` (bar, line, table; at most 4 series, colours checked on both themes). The figures are made up and the chart says so. An uploaded task has no chart. `english/RoomTabs.tsx` is the part switcher of the speaking, listening and writing rooms: labels must stay short enough for a phone.
- Sentence rewriting (writing room): a sentence written and checked is logged as `writing` under `viet` + its original text; the next one to do is read from that log, the text being written is kept in `psh.essay_drafts` under the drill id.
- Speed reading: `services/english/speedReading.ts` (stories, `madeUp: true` is shown on screen); the word count is counted, never typed in.
- Speaking: bundled content is split between `speakingLab.ts` and `speakingMore.ts`. Part 3 (`SPEAKING_PART3_TOPICS`) uses the Part 1 screen; the id "sp3-x" belongs to the cue card "sp2-x", and a new card needs its Part 3. An uploaded task may have `part3`; it shares the task's id.
- Long recordings with questions: `services/english/listeningSections.ts` (made-up people and places) + `english/ListeningSections.tsx`, drawn with `ReadingQuestionCard`. A wrong gap is reviewed as a form question, a wrong choice as dictation of the sentence holding the answer, so `referenceQuote` must be whole sentences. Drafts share `readingDrafts.ts`. An uploaded lesson has the same thing under `long` (`toSections`); the check insists that the quote is in one turn and holds the answer.
- Practice rooms put the exercise first: `english/ExercisePicker.tsx` (a select on a phone, buttons from `sm`), upload bar and voice offer at the foot, compact page header (`inRoom` in `EnglishPage`). Put nothing new above the exercise.
- Field checks shared by uploaded tasks and lessons: `services/english/fileCheck.ts`.
- Topic decks `topic-*.json` (20 words each): every word, meaning and IPA was looked up on Wiktionary; a word without an IPA there was left out.
- Several subjects: list them with `subjectsOf` (`utils`, Vietnamese order) and let the learner choose with `ExercisePicker` (a select on a phone). The Dashboard shows only `recentDecks` (4), never the whole list; the calendar and the activity log are on `/statistics` only. Say "cần ôn" for `summary.needReview`; "đến hạn" (reason `due` of `reviewReasons`) is only the scheduled part of it, never a card just answered wrong. New cards of `/today` come from uploaded decks before the bundled ones (`uploadedFirst` in `src/data`), unless the learner chose a deck or set an exam date.
- Uploaded decks: a file with the id of an uploaded deck asks first ("Lưu thành bộ mới" / "Cập nhật bộ cũ", `replaces` in `useImportState`). Questions are added, edited and deleted on the deck page, and edited while studying, in the search results and in the mistakes list from `AnswerNote` (`openItemEditor`, drawn by `ItemEditHost` in the Layout): `ui/ItemEditDialog.tsx`, only where `canEditDeck`; the item id never changes; a new content field needs an entry in its `FIELDS`. An open session shows the new version through `latestEntry` (cards, `ItemSummary` rows) and `withItem` (practice quiz; shuffled options remember their deck key in `from`). Deleting a deck or question, or "Học lại từ đầu", drops its progress (`forgetProgress`) and keeps activity, exams and notes; anything counted from the whole progress map goes through `liveProgress`. `validateCollection` messages are shown to the learner and copied for an AI: Vietnamese, with the JSON field name in quotes.
- `deckPrompt` (`services/templates/examples.ts`): the prompt that turns the learner's own material into a deck, one per template; a format change must update its `ITEM_RULES`. The app sends nothing.
- Vocabulary in quizzes: `WordNote` (`quiz/quizParts.tsx`) shows sound, meaning and example after an answer. The kind `listen` is a multiple-choice question with `say`; only `QuizSetup` offers it (`canListen`), never the mock exam or `/today`. `lookupWord` also finds a word by its inflected form.
- Excel / CSV decks (`services/templates/sheet.ts`, `utils/xlsx.ts`, no library: an .xlsx is a zip of XML the browser can unpack): one table for every item type, the filled columns tell the type; `COLUMNS` holds the accepted column names. Samples to fill in: `SHEET_SAMPLES` (upload tab). A row that cannot be read for certain is skipped with its number; text cells Excel turned into dates are named in a warning. Export (deck page, "Tải file về") writes the same columns, so a file can come back; the preview offers "Lưu vào" an uploaded deck (`mergeDeck.ts`: same word or question keeps its id and progress, empty cells keep the old content, nothing is removed; preselected when the file name is the deck id). `src/test/from-excel.xlsx` was saved by Excel itself: keep it as the test of the reader. Pasted tables (tabs) go through the same code. `sheetsToItems` reads every visible sheet (once one names its columns, sheets without names are left out), finds the names within the first 10 rows, accepts numbered options ("Đáp án 1"; an answer number that could also be an option's text is refused) and drops exact repeats. An uploaded deck's title and subject are edited in `ui/DeckEditDialog.tsx`; the exam date follows the last deck of a subject.
- Printing a deck (`ui/DeckPrint.tsx`, deck page): the listed items as a paper test, answers on a page of their own; everything else of that page is inside `print:hidden`. `/exam` prints a random paper with the same `usePrintSheet`. `fitExam` (`services/quiz/exam.ts`) cuts a ready-made exam size and its time down to a small subject; a time the learner typed stays. Long lists show 100 rows and "Hiện thêm". `playSound` opens the AudioContext after the first tap has been answered (it blocks the page): do not create one inside a click handler.
- Quick session: `/today` with route state `{ quick: true }` starts the first `QUICK` cards of today's plan. `services/weekRecap.ts` + `dashboard/WeekRecapCard.tsx` (`/statistics`): last 7 days and one next step; "đã thuộc" counts the cards first met this week that are mastered now (the log does not say when a card was mastered).
- Full speaking test on `/exam` (English only): `IeltsSpeakingTest` + `services/english/speakingTest.ts`. The voice asks, then each answer is recorded in memory only; no mark, no history entry. Stale voice endings are ignored through `step`.
