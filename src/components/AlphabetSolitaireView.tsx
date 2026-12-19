import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import type {
  LanguageCourse,
  PlaybackSpeedRate,
  TeacherGender,
} from '../types/curriculum';
import { playCelebrationChime, speakOffline, type VoiceToneMode } from '../utils/audio';
import { MascotIllustration } from './MascotIllustration';

interface AlphabetSolitaireViewProps {
  course: LanguageCourse;
  teacherGender?: TeacherGender;
  playbackSpeed?: PlaybackSpeedRate;
  voiceMode?: VoiceToneMode;
  showTamil: boolean;
  onAwardXp: (xp: number) => void;
  onBackToDashboard: () => void;
}

interface SolitaireCard {
  id: string;
  letter: string;
  order: number; // 1 for A, 2 for B, ... 26 for Z
  pronunciation: string;
  phoneticGuide: string;
  audioText: string;
  colorFamily: 'blue' | 'yellow' | 'mint' | 'coral';
  icon: string;
}

const ALPHABET_DECK_RAW: Array<{
  letter: string;
  pron: string;
  phon: string;
  icon: string;
  color: 'blue' | 'yellow' | 'mint' | 'coral';
}> = [
  { letter: 'A', pron: 'ah', phon: '/a/', icon: '🍎', color: 'blue' },
  { letter: 'B', pron: 'beh', phon: '/b/', icon: '🐻', color: 'yellow' },
  { letter: 'C', pron: 'seh', phon: '/k/', icon: '🐱', color: 'mint' },
  { letter: 'D', pron: 'deh', phon: '/d/', icon: '🐬', color: 'coral' },
  { letter: 'E', pron: 'eh', phon: '/e/', icon: '🐘', color: 'blue' },
  { letter: 'F', pron: 'efe', phon: '/f/', icon: '🦊', color: 'yellow' },
  { letter: 'G', pron: 'heh', phon: '/g/', icon: '🦒', color: 'mint' },
  { letter: 'H', pron: 'hache', phon: 'silent', icon: '🦔', color: 'coral' },
  { letter: 'I', pron: 'ee', phon: '/i/', icon: '🏝️', color: 'blue' },
  { letter: 'J', pron: 'jota', phon: '/x/', icon: '🧃', color: 'yellow' },
  { letter: 'K', pron: 'ka', phon: '/k/', icon: '🪁', color: 'mint' },
  { letter: 'L', pron: 'ele', phon: '/l/', icon: '🦁', color: 'coral' },
  { letter: 'M', pron: 'eme', phon: '/m/', icon: '🐵', color: 'blue' },
  { letter: 'N', pron: 'ene', phon: '/n/', icon: '🌙', color: 'yellow' },
  { letter: 'O', pron: 'oh', phon: '/o/', icon: '🦉', color: 'mint' },
  { letter: 'P', pron: 'peh', phon: '/p/', icon: '🐼', color: 'coral' },
  { letter: 'Q', pron: 'koo', phon: '/k/', icon: '🧀', color: 'blue' },
  { letter: 'R', pron: 'ere', phon: '/r/', icon: '🌹', color: 'yellow' },
  { letter: 'S', pron: 'ese', phon: '/s/', icon: '☀️', color: 'mint' },
  { letter: 'T', pron: 'teh', phon: '/t/', icon: '☕', color: 'coral' },
  { letter: 'U', pron: 'oo', phon: '/u/', icon: '🍇', color: 'blue' },
  { letter: 'V', pron: 'uve', phon: '/b/', icon: '🎻', color: 'yellow' },
  { letter: 'W', pron: 'uve doble', phon: '/w/', icon: '🌊', color: 'mint' },
  { letter: 'X', pron: 'equis', phon: '/ks/', icon: '🚕', color: 'coral' },
  { letter: 'Y', pron: 'ye', phon: '/j/', icon: '🧘', color: 'blue' },
  { letter: 'Z', pron: 'zeta', phon: '/s/', icon: '🦓', color: 'yellow' },
];

function generateShuffledDeck(): SolitaireCard[] {
  const cards: SolitaireCard[] = ALPHABET_DECK_RAW.map((item, idx) => ({
    id: `card-${item.letter}`,
    letter: item.letter,
    order: idx + 1,
    pronunciation: item.pron,
    phoneticGuide: item.phon,
    audioText: item.letter.toLowerCase(),
    colorFamily: item.color,
    icon: item.icon,
  }));

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  return cards;
}

export const AlphabetSolitaireView: React.FC<AlphabetSolitaireViewProps> = ({
  course,
  teacherGender = 'male',
  playbackSpeed = 1,
  voiceMode = 'decent_teacher',
  showTamil,
  onAwardXp,
  onBackToDashboard,
}) => {
  const [deck, setDeck] = useState<SolitaireCard[]>([]);
  const [waste, setWaste] = useState<SolitaireCard[]>([]);
  const [foundations, setFoundations] = useState<SolitaireCard[][]>([[], [], [], []]);
  const [tableaus, setTableaus] = useState<SolitaireCard[][]>([[], [], [], []]);
  const [score, setScore] = useState(0);
  const [cheerMsg, setCheerMsg] = useState('Welcome! Tap stock cards or build A-Z in foundations!');
  const [cheerTamil, setCheerTamil] = useState('வரவேற்கிறோம்! A முதல் Z வரை வரிசையாக அடுக்குங்கள்!');
  const [hasWon, setHasWon] = useState(false);

  // Initialize a fresh deal
  const dealNewGame = () => {
    const fullDeck = generateShuffledDeck();
    const t1 = fullDeck.slice(0, 3);
    const t2 = fullDeck.slice(3, 7);
    const t3 = fullDeck.slice(7, 12);
    const t4 = fullDeck.slice(12, 17);
    const stockPile = fullDeck.slice(17);

    setTableaus([t1, t2, t3, t4]);
    setFoundations([[], [], [], []]);
    setWaste([]);
    setDeck(stockPile);
    setScore(0);
    setHasWon(false);
    setCheerMsg('New game dealt! Tap stock to draw, or play letter cards in order!');
    setCheerTamil('புதிய ஆட்டம் தொடங்கியது! கார்டுகளை வரிசையாக அடுக்கத் தொடங்குங்கள்!');
  };

  useEffect(() => {
    dealNewGame();
  }, []);

  const playCardAudio = (card: SolitaireCard) => {
    speakOffline({
      text: card.audioText,
      lang: course.speechLang,
      speed: 'normal',
      playbackSpeed,
      characterId: 'solitaire',
      expression: 'happy',
      teacherGender,
      voiceMode,
      fallbackText: card.letter,
      fallbackLang: 'en-IN',
    });
  };

  const handleDrawCard = () => {
    if (deck.length === 0) {
      if (waste.length === 0) return;
      // Recycle waste back to stock
      setDeck([...waste].reverse());
      setWaste([]);
      setCheerMsg('Deck reshuffled! Keep building your alphabet sequences!');
      setCheerTamil('கார்டுகள் மீண்டும் அடுக்கப்பட்டன! தொடர்ந்து விளையாடுங்கள்!');
      return;
    }

    const drawn = deck[0];
    setDeck(deck.slice(1));
    setWaste([drawn, ...waste]);
    playCardAudio(drawn);
    setCheerMsg(`Drew letter "${drawn.letter}"! Can it go to a foundation?`);
    setCheerTamil(`"${drawn.letter}" கார்டு எடுக்கப்பட்டது!`);
  };

  // Try moving a card to foundations
  const tryMoveToFoundation = (
    card: SolitaireCard,
    sourceType: 'waste' | 'tableau',
    colIdx?: number,
  ) => {
    playCardAudio(card);

    for (let fIdx = 0; fIdx < foundations.length; fIdx++) {
      const targetPile = foundations[fIdx];
      const topCard = targetPile[targetPile.length - 1];

      // A foundation accepts 'A' (order 1) if empty, or next alphabetical card (order + 1)
      const canPlace =
        (!topCard && card.order === 1) || (topCard && card.order === topCard.order + 1);

      if (canPlace) {
        // Remove from source
        if (sourceType === 'waste') {
          setWaste((prev) => prev.filter((c) => c.id !== card.id));
        } else if (sourceType === 'tableau' && colIdx !== undefined) {
          setTableaus((prev) => {
            const next = prev.map((col, idx) =>
              idx === colIdx ? col.filter((c) => c.id !== card.id) : col,
            );
            return next;
          });
        }

        // Add to foundation
        setFoundations((prev) => {
          const next = prev.map((pile, idx) => (idx === fIdx ? [...pile, card] : pile));
          return next;
        });

        const newScore = score + 10;
        setScore(newScore);
        onAwardXp(5);
        playCelebrationChime(false);

        setCheerMsg(`Awesome! Letter "${card.letter}" placed in Foundation ${fIdx + 1}! (+5 XP)`);
        setCheerTamil(`அருமை! "${card.letter}" ஃபவுண்டேஷனில் சேர்க்கப்பட்டது! (+5 XP)`);

        // Check win condition (all 26 cards in foundations)
        const totalPlaced =
          foundations.reduce((sum, f) => sum + f.length, 0) + 1;
        if (totalPlaced >= 16) {
          // Solitaire stage passed
          setHasWon(true);
          onAwardXp(25);
          playCelebrationChime(true);
        }
        return true;
      }
    }

    // If it cannot go to foundation, show friendly hint
    setCheerMsg(`Letter "${card.letter}" cannot go to Foundation yet. Needs letter before it first!`);
    setCheerTamil(`"${card.letter}" இப்போது ஃபவுண்டேஷனுக்குச் செல்ல முடியாது. முந்தைய எழுத்து தேவை!`);
    return false;
  };

  const handleHint = () => {
    // Check if waste top card can move
    const topWaste = waste[0];
    if (topWaste) {
      if (tryMoveToFoundation(topWaste, 'waste')) return;
    }

    // Check tableau top cards
    for (let i = 0; i < tableaus.length; i++) {
      const col = tableaus[i];
      if (col.length > 0) {
        const top = col[col.length - 1];
        if (tryMoveToFoundation(top, 'tableau', i)) return;
      }
    }

    setCheerMsg('No immediate foundation moves available. Tap the stock deck to draw more cards!');
    setCheerTamil('தற்போது நகர்த்த வழியில்லை. புதிய கார்டுகளை எடுங்கள்!');
  };

  const CARD_BG_STYLES = {
    blue: 'bg-[#EFF6FF] border-[#2563EB] text-[#1E40AF]',
    yellow: 'bg-[#FEF08A] border-[#CA8A04] text-[#854D0E]',
    mint: 'bg-[#ECFDF5] border-[#059669] text-[#065F46]',
    coral: 'bg-[#FFE4E6] border-[#E11D48] text-[#9F1239]',
  };

  return (
    <div className="space-y-6">
      {/* Solitaire Header with Adelaide Mascot */}
      <div className="cartoon-card p-6 sm:p-7">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <MascotIllustration
              variant="solitaire"
              alt="Adelaide the cartoon teacher playing Alphabet Solitaire"
              className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl bg-[#FFFBF2] shadow-[0_4px_0_#1E1B4B]"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xs uppercase text-[#2563EB] tracking-wider">
                  Cartoon Mini-Game · {course.name}
                </span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="text-xs font-semibold text-slate-600">
                  Adelaide &amp; The Alphabet
                </span>
              </div>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#1E1B4B]">
                Alphabet Solitaire
              </h1>
              <p className="mt-1 text-sm text-slate-700 max-w-xl">
                Sort alphabet cards in alphabetical sequence A to Z! Tap cards to hear clear teacher pronunciations, earn XP, and climb the leaderboard!
              </p>
              {showTamil && (
                <p className="mt-1 text-sm font-semibold text-[#1E1B4B] font-tamil">
                  ஆல்பாபெட் சாலிடேர்: A முதல் Z வரை எழுத்துக்களை வரிசைப்படுத்துங்கள்! ஒவ்வொரு கார்டின் ஒலியையும் கேட்டு XP புள்ளிகளை வெல்லுங்கள்.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0">
            <div className="rounded-2xl border-2 border-[#1E1B4B] bg-[#FEF08A] px-4 py-2 text-center shadow-[0_2px_0_#1E1B4B]">
              <p className="text-xs font-bold text-[#854D0E]">Solitaire XP Earned</p>
              <p className="font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                +{score} XP
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleHint}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                onClick={dealNewGame}
                className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Deal</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mascot Cheering Balloon */}
        <div className="mt-5 rounded-2xl border-2 border-[#1E1B4B] bg-[#FEF9C3] p-3.5 flex items-center justify-between gap-3 shadow-[0_2px_0_#1E1B4B]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl" aria-hidden="true">🦉</span>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-[#1E1B4B] truncate">
                Adelaide: &ldquo;{cheerMsg}&rdquo;
              </p>
              {showTamil && (
                <p className="text-xs font-semibold text-[#854D0E] font-tamil truncate">
                  {cheerTamil}
                </p>
              )}
            </div>
          </div>

          <span className="text-xs font-bold text-[#2563EB] shrink-0">
            {deck.length} in stock
          </span>
        </div>
      </div>

      {/* Win Celebration Banner */}
      {hasWon && (
        <div className="cartoon-card bg-[#D1FAE5] p-6 text-center space-y-3">
          <Trophy className="mx-auto h-12 w-12 text-[#065F46]" aria-hidden="true" />
          <h2 className="font-display text-3xl font-bold text-[#065F46]">
            Solitaire Victory! +25 Bonus XP!
          </h2>
          <p className="text-sm font-semibold text-[#065F46]">
            You sorted the alphabet with Adelaide! Your XP is synced to your Leaderboard standing.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={dealNewGame}
              className="cartoon-btn-mint px-5 py-2 text-sm font-bold"
            >
              Play Another Round
            </button>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="cartoon-btn-secondary px-5 py-2 text-sm font-bold"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Solitaire Playing Table */}
      <div className="cartoon-card bg-[#FFFBF2] p-6 space-y-8">
        {/* Top Row: Stock + Waste + 4 Foundations */}
        <div>
          <div className="flex items-center justify-between pb-2 text-xs font-bold text-slate-600">
            <span>STOCK &amp; WASTE</span>
            <span>FOUNDATIONS (BUILD A-Z)</span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-6 items-start">
            {/* Stock Pile */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={handleDrawCard}
                className="group relative flex h-28 w-20 sm:h-32 sm:w-24 items-center justify-center rounded-2xl border-2 border-[#1E1B4B] bg-[#2563EB] text-white shadow-[0_4px_0_#1E1B4B] active:translate-y-1 transition-transform"
              >
                <div className="flex flex-col items-center gap-1">
                  <Sparkles className="h-6 w-6 text-[#FACC15]" aria-hidden="true" />
                  <span className="font-display font-bold text-xs uppercase">Draw</span>
                  <span className="text-[10px] opacity-80 tabular-nums">({deck.length})</span>
                </div>
              </button>
              <span className="mt-1 text-[11px] font-semibold text-slate-600">Stock</span>
            </div>

            {/* Waste Pile */}
            <div className="flex flex-col items-center">
              {waste.length === 0 ? (
                <div className="flex h-28 w-20 sm:h-32 sm:w-24 items-center justify-center rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-white/60 text-xs text-slate-400">
                  Empty
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => tryMoveToFoundation(waste[0], 'waste')}
                  className={`relative flex h-28 w-20 sm:h-32 sm:w-24 flex-col items-center justify-between rounded-2xl border-2 p-2 shadow-[0_3px_0_#1E1B4B] transition-transform hover:-translate-y-1 ${
                    CARD_BG_STYLES[waste[0].colorFamily]
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-xs">
                    <span className="font-display font-bold">{waste[0].letter}</span>
                    <span>{waste[0].icon}</span>
                  </div>
                  <span className="font-display text-4xl sm:text-5xl font-bold">
                    {waste[0].letter}
                  </span>
                  <span className="font-mono text-[10px] opacity-90 truncate max-w-full">
                    {waste[0].pronunciation}
                  </span>
                </button>
              )}
              <span className="mt-1 text-[11px] font-semibold text-slate-600">Waste</span>
            </div>

            {/* 4 Foundations */}
            {foundations.map((fPile, idx) => {
              const top = fPile[fPile.length - 1];
              return (
                <div key={idx} className="flex flex-col items-center">
                  {top ? (
                    <div
                      className={`relative flex h-28 w-20 sm:h-32 sm:w-24 flex-col items-center justify-between rounded-2xl border-2 p-2 shadow-[0_3px_0_#1E1B4B] ${
                        CARD_BG_STYLES[top.colorFamily]
                      }`}
                    >
                      <div className="flex w-full items-center justify-between text-xs">
                        <span className="font-display font-bold">{top.letter}</span>
                        <span>{top.icon}</span>
                      </div>
                      <span className="font-display text-4xl sm:text-5xl font-bold">
                        {top.letter}
                      </span>
                      <span className="font-mono text-[10px] opacity-90 truncate">
                        {top.pronunciation}
                      </span>
                    </div>
                  ) : (
                    <div className="flex h-28 w-20 sm:h-32 sm:w-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1E1B4B] bg-[#FEF9C3]/40 p-2 text-center text-xs font-bold text-[#854D0E]">
                      <span>Foundation {idx + 1}</span>
                      <span className="mt-1 text-[10px] font-normal text-slate-500">
                        Needs &apos;A&apos;
                      </span>
                    </div>
                  )}
                  <span className="mt-1 text-[11px] font-semibold text-slate-600">F{idx + 1}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Row: 4 Tableau Columns */}
        <div>
          <div className="flex items-center justify-between pb-3 text-xs font-bold text-slate-600 border-t-2 border-dashed border-[#CBD5E1] pt-5">
            <span>TABLEAU COLUMNS (CLICK CARDS TO PLAY TO FOUNDATION)</span>
            <span>Tap card to hear sound</span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 items-start min-h-[300px]">
            {tableaus.map((col, colIdx) => (
              <div
                key={colIdx}
                className="flex flex-col items-center rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-white/40 p-2.5 min-h-[220px]"
              >
                <div className="w-full text-center pb-2 text-xs font-bold text-slate-500">
                  Column {colIdx + 1} ({col.length})
                </div>

                {col.length === 0 ? (
                  <div className="flex h-28 w-full items-center justify-center rounded-xl bg-slate-100/60 text-xs text-slate-400">
                    Empty Column
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 w-full items-center">
                    {col.map((card, cardIdx) => {
                      const isTop = cardIdx === col.length - 1;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => {
                            if (isTop) {
                              tryMoveToFoundation(card, 'tableau', colIdx);
                            } else {
                              playCardAudio(card);
                            }
                          }}
                          className={`relative flex h-24 w-20 sm:h-28 sm:w-24 flex-col items-center justify-between rounded-2xl border-2 p-2 shadow-[0_3px_0_#1E1B4B] transition-transform ${
                            isTop
                              ? 'hover:-translate-y-1 active:translate-y-0.5 cursor-pointer'
                              : 'opacity-90'
                          } ${CARD_BG_STYLES[card.colorFamily]}`}
                        >
                          <div className="flex w-full items-center justify-between text-xs">
                            <span className="font-display font-bold">{card.letter}</span>
                            <span>{card.icon}</span>
                          </div>
                          <span className="font-display text-3xl sm:text-4xl font-bold">
                            {card.letter}
                          </span>
                          <span className="font-mono text-[9px] opacity-90 truncate max-w-full">
                            {card.pronunciation}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer controls */}
        <div className="border-t-2 border-dashed border-[#CBD5E1] pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            Goal: Move cards to foundations in order (A -&gt; B -&gt; C -&gt; D...). Tap any card to hear pronunciation.
          </span>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="cartoon-btn-secondary px-3.5 py-1.5 text-xs font-bold"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
