import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw } from 'lucide-react';
import { CelebrationCanvas } from './CelebrationCanvas';
import { EditorialImage } from './EditorialImage';

const KEEPSAKE_IMAGE = '/src/assets/images/moment_ring_keepsake_1796234972687.jpg';

const DODGE_NOTES = [
  'Almost—try the other one.',
  'That button prefers not to be pressed.',
  'Still slipping away.',
  'There is really only one answer here.',
];

interface Point {
  x: number;
  y: number;
}

export function ProposalStage() {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const yesBtnRef = useRef<HTMLButtonElement | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);

  const [hasDodged, setHasDodged] = useState(false);
  const [noPosition, setNoPosition] = useState<Point>({ x: 0, y: 0 });
  const [dodgeCount, setDodgeCount] = useState(0);
  const [accepted, setAccepted] = useState(false);

  const lastDodgeTimeRef = useRef<number>(0);

  const evadeFromPointer = useCallback(
    (pointerClientX?: number, pointerClientY?: number, force = false) => {
      const arena = arenaRef.current;
      const noBtn = noBtnRef.current;
      const yesBtn = yesBtnRef.current;
      if (!arena || !noBtn) return;

      const now = performance.now();
      if (!force && now - lastDodgeTimeRef.current < 80) {
        return;
      }
      lastDodgeTimeRef.current = now;

      const arenaRect = arena.getBoundingClientRect();
      const noRect = noBtn.getBoundingClientRect();
      const yesRect = yesBtn?.getBoundingClientRect();
      const contentRect = contentRef.current?.getBoundingClientRect();

      const btnW = Math.max(noRect.width, 96);
      const btnH = Math.max(noRect.height, 48);
      const pad = 20;

      const minX = pad;
      const maxX = Math.max(pad, arenaRect.width - btnW - pad);
      const minY = pad;
      const maxY = Math.max(pad, arenaRect.height - btnH - pad);

      const pointerRelX =
        pointerClientX !== undefined ? pointerClientX - arenaRect.left : arenaRect.width / 2;
      const pointerRelY =
        pointerClientY !== undefined ? pointerClientY - arenaRect.top : arenaRect.height / 2;

      const yesBox = yesRect
        ? {
            left: yesRect.left - arenaRect.left - 28,
            right: yesRect.right - arenaRect.left + 28,
            top: yesRect.top - arenaRect.top - 24,
            bottom: yesRect.bottom - arenaRect.top + 24,
          }
        : null;

      const contentBox = contentRect
        ? {
            left: contentRect.left - arenaRect.left - 12,
            right: contentRect.right - arenaRect.left + 12,
            top: contentRect.top - arenaRect.top - 12,
            bottom: contentRect.bottom - arenaRect.top + 16,
          }
        : null;

      const currentCenterX = hasDodged
        ? noPosition.x + btnW / 2
        : noRect.left - arenaRect.left + btnW / 2;
      const currentCenterY = hasDodged
        ? noPosition.y + btnH / 2
        : noRect.top - arenaRect.top + btnH / 2;

      let bestCandidate: Point = { x: minX, y: maxY };
      let bestScore = -Infinity;

      for (let i = 0; i < 40; i += 1) {
        const cx = minX + Math.random() * Math.max(1, maxX - minX);
        const cy = minY + Math.random() * Math.max(1, maxY - minY);

        const overlapsYes =
          yesBox !== null &&
          cx < yesBox.right &&
          cx + btnW > yesBox.left &&
          cy < yesBox.bottom &&
          cy + btnH > yesBox.top;

        if (overlapsYes) continue;

        const overlapsContent =
          contentBox !== null &&
          cx < contentBox.right &&
          cx + btnW > contentBox.left &&
          cy < contentBox.bottom &&
          cy + btnH > contentBox.top;

        const candCenterX = cx + btnW / 2;
        const candCenterY = cy + btnH / 2;

        const distFromPointer = Math.hypot(candCenterX - pointerRelX, candCenterY - pointerRelY);
        const distFromCurrent = Math.hypot(candCenterX - currentCenterX, candCenterY - currentCenterY);

        let score = distFromPointer + Math.min(distFromCurrent, 180) * 0.65;
        if (overlapsContent) score -= 450;
        if (distFromCurrent < 75) score -= 300;

        if (score > bestScore) {
          bestScore = score;
          bestCandidate = { x: cx, y: cy };
        }
      }

      setHasDodged(true);
      setNoPosition(bestCandidate);
      setDodgeCount((count) => count + 1);
    },
    [hasDodged, noPosition.x, noPosition.y]
  );

  const handleArenaPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (accepted) return;
      const noBtn = noBtnRef.current;
      if (!noBtn) return;

      const rect = noBtn.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);

      const triggerRadius = Math.max(rect.width, rect.height) / 2 + 54;
      if (distance <= triggerRadius) {
        evadeFromPointer(event.clientX, event.clientY);
      }
    },
    [accepted, evadeFromPointer]
  );

  useEffect(() => {
    if (!hasDodged) return;
    const handleResize = () => {
      const arena = arenaRef.current;
      const noBtn = noBtnRef.current;
      if (!arena || !noBtn) return;
      const arenaRect = arena.getBoundingClientRect();
      const noRect = noBtn.getBoundingClientRect();
      const maxX = Math.max(20, arenaRect.width - noRect.width - 20);
      const maxY = Math.max(20, arenaRect.height - noRect.height - 20);
      setNoPosition((prev) => ({
        x: Math.min(Math.max(20, prev.x), maxX),
        y: Math.min(Math.max(20, prev.y), maxY),
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [hasDodged]);

  const handleReplay = () => {
    setAccepted(false);
    setHasDodged(false);
    setDodgeCount(0);
  };

  const noteText =
    dodgeCount > 0 ? DODGE_NOTES[(dodgeCount - 1) % DODGE_NOTES.length] : null;
  const yesScale = Math.min(1 + dodgeCount * 0.035, 1.18);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-8 sm:px-8">
      <CelebrationCanvas active={accepted} />

      <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#9F1239] tracking-tight text-center mb-6 sm:mb-8">
        I love you Rimi
      </h1>

      <div className="w-full max-w-2xl">
        {accepted ? (
          <div className="bg-white border border-[#E7E2D8] rounded-2xl px-8 py-14 sm:px-14 sm:py-16 text-center shadow-sm">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#9F1239]/10 text-[#9F1239] mb-6">
              <Heart className="w-7 h-7 fill-[#9F1239]" />
            </div>

            <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#1C1917] tracking-tight mb-4">
              You said yes!
            </h2>

            <p className="text-base sm:text-lg text-[#57534E] max-w-md mx-auto leading-relaxed mb-10">
              Here is to every tomorrow together.
            </p>

            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#44403C] hover:text-[#1C1917] bg-[#F5F1E9] hover:bg-[#EAE3D5] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </button>
          </div>
        ) : (
          <div
            ref={arenaRef}
            onPointerMove={handleArenaPointerMove}
            className="relative overflow-hidden bg-white border border-[#E7E2D8] rounded-2xl px-6 py-10 sm:px-14 sm:py-14 min-h-[430px] sm:min-h-[480px] flex flex-col items-center justify-center text-center shadow-sm select-none"
          >
            <div ref={contentRef} className="max-w-lg mx-auto flex flex-col items-center pointer-events-none">
              <div className="w-40 aspect-[4/3] rounded-xl overflow-hidden border border-[#E7E2D8] bg-[#EFEAE0] mb-7">
                <EditorialImage
                  src={KEEPSAKE_IMAGE}
                  alt="Gold solitaire ring in cream velvet box"
                  fallbackTitle="For You"
                  className="w-full h-full object-cover"
                />
              </div>

              <h2 className="font-serif text-4xl sm:text-6xl font-medium text-[#1C1917] tracking-tight leading-[1.08] mb-3">
                Will you marry me?
              </h2>

              <p className="text-sm sm:text-base text-[#78716C] min-h-[1.75rem]">
                {noteText ?? 'I only want forever with you.'}
              </p>
            </div>

            <div className="mt-9 flex items-center justify-center gap-5 min-h-[60px]">
              <button
                ref={yesBtnRef}
                type="button"
                onClick={() => setAccepted(true)}
                style={{ transform: `scale(${yesScale})` }}
                className="relative z-10 inline-flex items-center justify-center gap-2 min-h-[48px] px-8 py-3 text-base font-medium text-white bg-[#9F1239] hover:bg-[#881337] active:scale-[0.98] rounded-lg shadow-sm transition-transform duration-150 ease-out cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9F1239]"
              >
                <Heart className="w-4 h-4 fill-white/90" aria-hidden="true" />
                <span>Yes</span>
              </button>

              <button
                ref={noBtnRef}
                type="button"
                tabIndex={-1}
                aria-label="No"
                onPointerEnter={(e) => evadeFromPointer(e.clientX, e.clientY, true)}
                onMouseEnter={(e) => evadeFromPointer(e.clientX, e.clientY, true)}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  evadeFromPointer(e.clientX, e.clientY, true);
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const touch = e.touches[0];
                  evadeFromPointer(touch?.clientX, touch?.clientY, true);
                }}
                onFocus={() => evadeFromPointer(undefined, undefined, true)}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  evadeFromPointer(e.clientX, e.clientY, true);
                }}
                style={
                  hasDodged
                    ? {
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        transform: `translate3d(${noPosition.x}px, ${noPosition.y}px, 0)`,
                        transition: 'transform 130ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }
                    : undefined
                }
                className="z-20 inline-flex items-center justify-center min-h-[48px] px-8 py-3 text-base font-medium text-[#44403C] bg-[#F5F1E9] border border-[#DDD4C5] rounded-lg cursor-pointer whitespace-nowrap shrink-0 touch-none"
              >
                No
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
