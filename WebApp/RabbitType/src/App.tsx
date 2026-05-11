import { useEffect, useRef, useState } from 'react';
import bunny1 from './assets/1.png';
import bunny2 from './assets/2.png';
import bunny3 from './assets/3.png';
import bunny4 from './assets/4.png';
import bunny5 from './assets/5.png';
import bunny6 from './assets/6.png';
import bunny7 from './assets/7.png';
import bunny8 from './assets/8.png';
import bunny9 from './assets/9.png';
import bunny10 from './assets/10.png';

const BUNNY_IMAGES = [bunny1, bunny2, bunny3, bunny4, bunny5, bunny6, bunny7, bunny8, bunny9, bunny10];

interface FallingWord {
  id: string;
  text: string;
  x: number;
  y: number;
  speed: number;
  spawnTime: number;
}

interface StageData {
  title: string;
  description: string;
  words: string[];
  spawnInterval: number;
  speedRange: [number, number];
}

const GAME_SETTINGS = {
  initialLives: 5,
  maxWords: 6,
  bumpScore: 10,
  comboBonus: 2,
  speedBonusMax: 20,
  speedBonusTime: 10,
  bunnyMaxWeight: 1.2,
  bunnyMinWeight: 0.6,
  missWeightStep: 0.08,
  hitWeightStep: 0.06,
  wordsPerStage: 30,
  fallBottomY: 82,
};

const STAGES: StageData[] = [
  {
    title: '1단계',
    description: 'ㅁ ㄴ ㅇ ㄹ | ㅓ ㅏ ㅣ ; — 홈 포지션 단독',
    words: ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅓ', 'ㅏ', 'ㅣ', ';'],
    spawnInterval: 2200,
    speedRange: [0.2, 0.28],
  },
  {
    title: '2단계',
    description: 'ㅎ ㅗ \' 추가 — 확장 단독 자모/기호',
    words: ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅓ', 'ㅏ', 'ㅣ', ';', 'ㅎ', 'ㅗ', "'"],
    spawnInterval: 2200,
    speedRange: [0.2, 0.28],
  },
  {
    title: '3단계',
    description: 'ㅁ ㄴ ㅇ ㄹ | ㅓ ㅏ ㅣ 조합 — 홈 포지션',
    words: [
      '아', '어', '이', '나', '너', '니', '라', '러', '리', '마', '머', '미',
      '아이', '나라', '이마', '나이', '아니', '이리', '마리', '머리',
      '어미', '이미', '아마', '나리', '미나', '아나', '이나', '라마', '마니', '나미',
    ],
    spawnInterval: 2000,
    speedRange: [0.22, 0.32],
  },
  {
    title: '4단계',
    description: '가, 나, 다, 라, 마, 바, 사, 아, 자, 하',
    words: ['가', '나', '다', '라', '마', '바', '사', '아', '자', '하', '까', '따', '빠', '싸'],
    spawnInterval: 1700,
    speedRange: [0.32, 0.45],
  },
  {
    title: '5단계',
    description: '엄마, 아빠, 나라, 바다, 나무, 토끼, 당근',
    words: ['엄마', '아빠', '나라', '바다', '나무', '토끼', '당근', '아기', '학교', '사과'],
    spawnInterval: 1500,
    speedRange: [0.38, 0.52],
  },
  {
    title: '6단계',
    description: '어머니, 아버지, 고양이, 강아지, 자동차',
    words: ['어머니', '아버지', '고양이', '강아지', '자동차', '친구들', '별빛', '과자'],
    spawnInterval: 1300,
    speedRange: [0.45, 0.62],
  },
  {
    title: '7단계',
    description: '어머니 사랑, 토끼가 당근을 먹어요',
    words: ['어머니 사랑', '토끼가 당근을 먹어요', '오늘도 연습해요', '사랑해요', '행복한 하루', '함께해요'],
    spawnInterval: 1100,
    speedRange: [0.52, 0.7],
  },
];

const randomBetween = (min: number, max: number) => Math.random() * (max - min) + min;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default function App() {
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [stageClear, setStageClear] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [wordsCleared, setWordsCleared] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(GAME_SETTINGS.initialLives);
  const [words, setWords] = useState<FallingWord[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [bunnyWeight, setBunnyWeight] = useState(1);
  const [bunnyMood, setBunnyMood] = useState<'normal' | 'happy' | 'sad' | 'run'>('normal');
  const [compositionActive, setCompositionActive] = useState(false);
  const [feedback, setFeedback] = useState<string>('시작 버튼을 눌러서 귀여운 토끼와 연습해요!');
  const [flashing, setFlashing] = useState(false);
  const [breakingHeartIdx, setBreakingHeartIdx] = useState<number | null>(null);

  const lastFrameRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const spawnTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const comboRef = useRef(0);
  comboRef.current = combo;
  const wordsClearedRef = useRef(0);
  wordsClearedRef.current = wordsCleared;
  const missedIdsRef = useRef(new Set<string>());
  const justEndedCompositionRef = useRef(false);
  const prevLivesRef = useRef(GAME_SETTINGS.initialLives);

  const currentStage = STAGES[clamp(stageIndex, 0, STAGES.length - 1)];

  const bunnyImageIndex = Math.round(
    ((bunnyWeight - GAME_SETTINGS.bunnyMinWeight) / (GAME_SETTINGS.bunnyMaxWeight - GAME_SETTINGS.bunnyMinWeight)) * 9
  );
  const bunnyImage = BUNNY_IMAGES[clamp(bunnyImageIndex, 0, 9)];

  const addWord = () => {
    setWords((currentWords) => {
      if (currentWords.length >= GAME_SETTINGS.maxWords) return currentWords;
      const text = currentStage.words[Math.floor(Math.random() * currentStage.words.length)];
      const word: FallingWord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        text,
        x: Math.floor(randomBetween(8, 88)),
        y: -14,
        speed: randomBetween(currentStage.speedRange[0], currentStage.speedRange[1])
        * (1 + (wordsClearedRef.current / GAME_SETTINGS.wordsPerStage) * 0.6),
        spawnTime: Date.now(),
      };
      return [...currentWords, word];
    });
  };

  const resetGame = () => {
    setRunning(false);
    setGameOver(false);
    setPaused(false);
    setStageClear(false);
    setStageIndex(0);
    setWordsCleared(0);
    setScore(0);
    setCombo(0);
    setLives(GAME_SETTINGS.initialLives);
    setWords([]);
    setInputValue('');
    setBunnyWeight(1);
    setBunnyMood('normal');
    setFeedback('토끼와 함께 한글을 즐겁게 연습해요!');
    lastFrameRef.current = null;
    prevLivesRef.current = GAME_SETTINGS.initialLives;
    setFlashing(false);
    setBreakingHeartIdx(null);
    missedIdsRef.current.clear();
    if (spawnTimerRef.current) {
      window.clearInterval(spawnTimerRef.current);
      spawnTimerRef.current = null;
    }
  };

  const startGame = () => {
    if (running) return;
    setRunning(true);
    setGameOver(false);
    setPaused(false);
    setFeedback('단어가 떨어지기 시작했어요! 빠르게 입력할수록 높은 점수!');
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const advanceStage = () => {
    setStageClear(false);
    setStageIndex((prev) => prev + 1);
    setWordsCleared(0);
    missedIdsRef.current.clear();
    setCombo(0);
    setRunning(true);
    setFeedback('새 단계 시작! 더 어려운 단어를 연습해봐요.');
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleMiss = (missedWord: FallingWord) => {
    setScore((prev) => Math.max(0, prev - 1));
    setLives((prev) => Math.max(prev - 1, 0));
    setCombo(0);
    setBunnyWeight((prev) => clamp(prev - GAME_SETTINGS.missWeightStep, GAME_SETTINGS.bunnyMinWeight, GAME_SETTINGS.bunnyMaxWeight));
    setBunnyMood('sad');
    setFeedback(`놓쳤어요... "${missedWord.text}"이(가) 바닥에 닿았어요.`);
  };

  const handleHit = (matchedWord: FallingWord) => {
    const responseTime = (Date.now() - matchedWord.spawnTime) / 1000;
    const speedBonus = Math.max(0, Math.round(GAME_SETTINGS.speedBonusMax * (1 - responseTime / GAME_SETTINGS.speedBonusTime)));
    const points = GAME_SETTINGS.bumpScore + speedBonus + comboRef.current * GAME_SETTINGS.comboBonus;
    const speedMsg = speedBonus >= 15 ? ' ⚡ 번개 타이핑!' : speedBonus >= 8 ? ' 빠른 입력!' : '';

    setWords((currentWords) => currentWords.filter((it) => it.id !== matchedWord.id));
    setScore((prev) => prev + points);
    setCombo((prev) => prev + 1);
    setBunnyWeight((prev) => clamp(prev + GAME_SETTINGS.hitWeightStep, GAME_SETTINGS.bunnyMinWeight, GAME_SETTINGS.bunnyMaxWeight));
    setBunnyMood('happy');
    setFeedback(`+${points}점!${speedMsg} "${matchedWord.text}" 정답!`);
    setWordsCleared((prev) => prev + 1);
  };

  const findMatchingWord = (value: string) => {
    if (!value.trim()) return null;
    const candidates = words.filter((word) => word.text === value.trim());
    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      if (a.y !== b.y) return b.y - a.y;
      return a.id.localeCompare(b.id);
    });
    return candidates[0];
  };

  const commitInput = () => {
    if (compositionActive) return;
    setInputValue('');
    if (!inputValue.trim()) return;
    const match = findMatchingWord(inputValue);
    if (match) {
      handleHit(match);
    } else {
      setScore((prev) => Math.max(0, prev - 1));
      setLives((prev) => Math.max(prev - 1, 0));
      setCombo(0);
      setBunnyWeight((prev) => clamp(prev - GAME_SETTINGS.missWeightStep, GAME_SETTINGS.bunnyMinWeight, GAME_SETTINGS.bunnyMaxWeight));
      setBunnyMood('sad');
      setFeedback(`"${inputValue.trim()}" — 없는 단어예요!`);
    }
  };

  // rAF game loop
  useEffect(() => {
    if (!running || gameOver || paused || stageClear) return;
    lastFrameRef.current = null;

    const moveFrame = (timestamp: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = timestamp;
      }
      const delta = (timestamp - lastFrameRef.current) / 16.6;
      lastFrameRef.current = timestamp;

      setWords((currentWords) => {
        const nextWords = currentWords.map((word) => ({ ...word, y: word.y + word.speed * delta * 1.2 }));
        const missed = nextWords.filter((word) => word.y >= GAME_SETTINGS.fallBottomY && !missedIdsRef.current.has(word.id));
        missed.forEach((w) => {
          missedIdsRef.current.add(w.id);
          handleMiss(w);
        });
        return nextWords.filter((word) => word.y < GAME_SETTINGS.fallBottomY);
      });

      rafIdRef.current = requestAnimationFrame(moveFrame);
    };

    rafIdRef.current = requestAnimationFrame(moveFrame);
    return () => {
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
    };
  }, [running, gameOver, paused, stageClear]);

  // Word spawn interval
  useEffect(() => {
    if (!running || gameOver || paused || stageClear) return;
    if (spawnTimerRef.current) {
      window.clearInterval(spawnTimerRef.current);
    }
    spawnTimerRef.current = window.setInterval(addWord, currentStage.spawnInterval);
    return () => {
      if (spawnTimerRef.current) {
        window.clearInterval(spawnTimerRef.current);
      }
      spawnTimerRef.current = null;
    };
  }, [running, currentStage, gameOver, paused, stageClear]);

  // Game over when lives reach 0
  useEffect(() => {
    if (lives <= 0 && running) {
      setGameOver(true);
      setRunning(false);
      setBunnyMood('run');
      setFeedback('게임 오버! 토끼가 힘들어서 도망가요... 다시 시작해보세요.');
    }
  }, [lives, running]);

  // Flash + heart animation on life loss
  useEffect(() => {
    if (lives < prevLivesRef.current) {
      setFlashing(true);
      setBreakingHeartIdx(lives);
      const t = setTimeout(() => setBreakingHeartIdx(null), 600);
      prevLivesRef.current = lives;
      return () => clearTimeout(t);
    }
    prevLivesRef.current = lives;
  }, [lives]);

  // Stage clear when wordsCleared hits threshold
  useEffect(() => {
    if (!running || gameOver || wordsCleared < GAME_SETTINGS.wordsPerStage) return;
    setRunning(false);
    setWords([]);
    setStageClear(true);
    setBunnyMood('happy');
  }, [wordsCleared, running, gameOver]);

  // ESC to pause / Enter to advance stage
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && running && !gameOver) {
        setPaused((prev) => !prev);
      }
      if (e.key === 'Enter' && stageClear) {
        e.preventDefault();
        if (stageIndex < STAGES.length - 1) {
          advanceStage();
        } else {
          resetGame();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [running, gameOver, stageClear, stageIndex]);

  const isLastStage = stageIndex >= STAGES.length - 1;

  return (
    <div className="game-shell">
      {flashing && (
        <div className="flash-overlay" onAnimationEnd={() => setFlashing(false)} />
      )}
      <div className="sky-bg">
        <div className="cloud cloud--one" />
        <div className="cloud cloud--two" />
        <div className="cloud cloud--three" />
      </div>

      <div className="game-board">
        <header className="hud">
          <div>
            <span className="hud-label">점수</span>
            <strong>{score}</strong>
          </div>
          <div>
            <span className="hud-label">단계</span>
            <strong>{stageIndex + 1} / {STAGES.length}</strong>
          </div>
          <div>
            <span className="hud-label">목숨</span>
            <strong>
              {Array.from({ length: GAME_SETTINGS.initialLives }, (_, i) => (
                <span key={i} className={i === breakingHeartIdx ? 'heart heart--breaking' : 'heart'}>
                  {i < lives ? '❤️' : '🤍'}
                </span>
              ))}
            </strong>
          </div>
          <div>
            <span className="hud-label">콤보</span>
            <strong>{combo}</strong>
          </div>
        </header>

        <div className="stage-bar">
          <h1>토끼 타이핑 연습</h1>
          <p>{currentStage.title} · {currentStage.description}</p>
          {running && (
            <p className="stage-progress">
              {wordsCleared} / {GAME_SETTINGS.wordsPerStage}단어
              {paused ? ' · ⏸ 일시정지 (ESC로 재개)' : ' · ESC로 일시정지'}
            </p>
          )}
        </div>

        <div className="play-area">
          {words.map((word) => (
            <div
              key={word.id}
              className="falling-word"
              style={{ left: `${word.x}%`, top: `${word.y}%` }}
            >
              {word.text}
            </div>
          ))}

          {gameOver && (
            <div className="overlay">
              <div className="game-over-card">
                <h2>게임 오버</h2>
                <p>최종 점수: <strong>{score}점</strong></p>
                <p>다시 시작해서 토끼를 살찌워주세요!</p>
                <button className="primary-button" onClick={resetGame}>다시 시작</button>
              </div>
            </div>
          )}

          {paused && !gameOver && (
            <div className="overlay">
              <div className="game-over-card">
                <h2>⏸ 일시정지</h2>
                <p>ESC를 눌러 계속하세요</p>
              </div>
            </div>
          )}

          {stageClear && (
            <div className="overlay">
              <div className="game-over-card">
                {isLastStage ? (
                  <>
                    <h2>🎉 모든 단계 완료!</h2>
                    <p>총 점수: <strong>{score}점</strong></p>
                    <p>한글 타이핑 마스터!</p>
                    <button className="primary-button" onClick={resetGame}>처음부터 다시</button>
                  </>
                ) : (
                  <>
                    <h2>✨ {currentStage.title} 완료!</h2>
                    <p>다음: <strong>{STAGES[stageIndex + 1].title}</strong></p>
                    <p className="hint">{STAGES[stageIndex + 1].description}</p>
                    <p className="hint">Enter를 눌러 계속하세요</p>
                    <button className="primary-button" onClick={advanceStage}>다음 단계 →</button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="status-row">
          <div className="status-card">
            <p className="small-label">토끼 상태</p>
            <span>
              {bunnyMood === 'happy' ? '😊 행복해요!'
                : bunnyMood === 'sad' ? '😢 슬퍼요'
                : bunnyMood === 'run' ? '🏃‍♀️ 도망가요'
                : '🐰 보통이에요'}
            </span>
          </div>
          <div className="status-card">
            <p className="small-label">오늘의 코멘트</p>
            <span>{feedback}</span>
          </div>
          <button className="primary-button" onClick={running ? resetGame : startGame}>
            {running ? '초기화' : gameOver ? '다시 시작' : '게임 시작'}
          </button>
        </div>

        <div className="ground-row">
          <div className="bunny-area">
            <div className={`bunny bunny--${bunnyMood}`}>
              <img src={bunnyImage} alt="토끼" className="bunny-img" />
            </div>
          </div>

          <div className="input-card">
            <label htmlFor="typingInput">입력창</label>
            <input
              ref={inputRef}
              id="typingInput"
              value={inputValue}
              disabled={!running || gameOver || paused || stageClear}
              onCompositionStart={() => setCompositionActive(true)}
              onCompositionEnd={(event) => {
                setCompositionActive(false);
                setInputValue(event.currentTarget.value);
                justEndedCompositionRef.current = true;
              }}
              onChange={(event) => {
                setInputValue(event.currentTarget.value);
                if (justEndedCompositionRef.current) {
                  justEndedCompositionRef.current = false;
                  const match = findMatchingWord(event.currentTarget.value);
                  if (match) {
                    handleHit(match);
                    setInputValue('');
                  }
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitInput();
                }
              }}
              placeholder="떨어지는 단어를 입력하고 Enter"
            />
            <p className="hint">빠르게 입력할수록 더 높은 점수! Enter로도 확인할 수 있어요.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
