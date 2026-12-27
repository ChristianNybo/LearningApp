import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DINOSAURS } from '../blocks/dinosaurs';
import { typeOf } from '../blocks/placed';
import { getStrings, useStrings } from '../i18n';
import { speech } from '../services/speech';
import { guideOf, useGameStore } from '../state/gameStore';
import { useEggStore } from '../state/eggs';
import { getWorld } from '../state/world';
import { useHungerStore } from '../state/hunger';
import { useViewStore } from '../state/viewStore';
import { GuideBar } from './GuideBar';
import { GuideDone } from './GuideDone';
import { GuidePanel } from './GuidePanel';
import { Hotbar } from './Hotbar';
import { BuildsPanel } from './BuildsPanel';
import { BlockIcon, BuildsIcon, HomeIcon, PlusIcon } from './icons';
import { FeedingRound } from './FeedingRound';
import { LearningRound } from './LearningRound';
import { ModeToggle } from './ModeToggle';
import { ParentGate } from './ParentGate';
import { ParentPanel } from './ParentPanel';
import { ShopPanel } from './ShopPanel';
import { TownPanel } from './TownPanel';
import { TurnButton } from './TurnButton';
import { useWalkKeys } from './useWalkKeys';
import { WalkModeButton } from './WalkModeButton';
import { WalkPad } from './WalkPad';

export function Hud() {
  const strings = useStrings();
  const inventory = useGameStore((state) => state.inventory);
  const isCreative = useGameStore((state) => state.settings.creativeMode);
  const walkPad = useGameStore((state) => state.settings.walkPad);
  const isWalkMode = useViewStore((state) => state.isWalkMode);
  const isTown = useGameStore((state) => state.isTown);
  const nudges = useGameStore((state) => state.emptyPoolNudges);
  const feeding = useHungerStore((state) => state.feeding);
  const hatching = useEggStore((state) => state.hatching);
  const closeEgg = useCallback(() => {
    const egg = useEggStore.getState().hatching;
    useEggStore.getState().close();
    if (!egg) return;
    // A little one that has just come out hops for joy.
    const { baby } = DINOSAURS[egg.type];
    const block = getWorld().blocks[egg.key];
    if (block && typeOf(block) === baby) useViewStore.getState().greet(egg.key, baby, true);
  }, []);
  const requestHome = useViewStore((state) => state.requestHome);
  const setHudInsets = useViewStore((state) => state.setHudInsets);
  const [isLearning, setIsLearning] = useState(false);
  const closeLearning = useCallback(() => setIsLearning(false), []);
  const [isParentOpen, setIsParentOpen] = useState(false);
  // The menus show pictures of the builds, with the animals where they are now.
  const settleAnimals = useGameStore((state) => state.settleAnimals);
  const openParent = useCallback(() => {
    settleAnimals();
    setIsParentOpen(true);
  }, [settleAnimals]);
  const closeParent = useCallback(() => setIsParentOpen(false), []);
  const [isChoosing, setIsChoosing] = useState(false);
  const closeBuilds = useCallback(() => setIsChoosing(false), []);
  const [isMoving, setIsMoving] = useState(false);
  const openMoving = useCallback(() => {
    setIsChoosing(false);
    setIsMoving(true);
  }, []);
  const closeMoving = useCallback(() => setIsMoving(false), []);
  const guide = useGameStore(guideOf);
  const [isPicking, setIsPicking] = useState(false);
  const openModels = useCallback(() => {
    setIsChoosing(false);
    setIsPicking(true);
  }, []);
  const closeModels = useCallback(() => setIsPicking(false), []);
  const [isShopping, setIsShopping] = useState(false);
  const openShop = useCallback(() => setIsShopping(true), []);
  const closeShop = useCallback(() => setIsShopping(false), []);
  const earnFromShop = useCallback(() => {
    setIsShopping(false);
    setIsLearning(true);
  }, []);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useWalkKeys();

  // Not when the game opens in the town, because phones allow no sound before the first tap.
  const wasTown = useRef(isTown);
  useEffect(() => {
    if (isTown && !wasTown.current) {
      const { town, locale } = getStrings();
      void speech.speak(town.spoken, locale);
    }
    wasTown.current = isTown;
  }, [isTown]);

  // Tell the camera how much of the screen the bars cover.
  useLayoutEffect(() => {
    const measure = () => setHudInsets(top.current!.offsetHeight, bottom.current!.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(top.current!);
    observer.observe(bottom.current!);
    return () => observer.disconnect();
  }, [setHudInsets]);

  return (
    <div className="hud">
      <div ref={top} className="hud-top flex items-center justify-between">
        <button
          key={nudges}
          type="button"
          onClick={() => void speech.speak(isCreative ? strings.haveUnlimited : strings.haveBlocks(inventory), strings.locale)}
          className={`flex h-12 items-center gap-2 rounded-full bg-white/90 px-4 text-2xl font-extrabold text-amber-700 tabular-nums shadow-md active:scale-95 ${nudges > 0 ? 'nudge' : ''}`}
        >
          <BlockIcon />
          <span role="status" aria-label={isCreative ? strings.unlimitedBlocks : strings.blocksLeft(inventory)}>
            <span aria-hidden>{isCreative ? '∞' : inventory}</span>
          </span>
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label={strings.builds.button}
            onClick={() => {
              settleAnimals();
              setIsChoosing(true);
            }}
            className="grid size-12 place-items-center rounded-full bg-white/90 text-green-700 shadow-md active:scale-95"
          >
            <BuildsIcon />
          </button>
          <ParentGate onOpen={openParent} />
          <button
            type="button"
            aria-label={strings.home}
            onClick={requestHome}
            className="grid size-12 place-items-center rounded-full bg-white/90 text-sky-700 shadow-md active:scale-95"
          >
            <HomeIcon />
          </button>
        </div>
      </div>
      <div
        ref={bottom}
        className="hud-bottom relative flex flex-col items-center justify-center gap-2 landscape:flex-row landscape:gap-2"
      >
        {isWalkMode && <WalkPad side={walkPad} />}
        <WalkModeButton side={walkPad === 'left' ? 'right' : 'left'} />
        <TurnButton side={walkPad === 'left' ? 'right' : 'left'} />
        <div className="flex shrink-0 items-center gap-2">
          <ModeToggle />
          <button
            type="button"
            aria-label={strings.earnLabel}
            onClick={() => setIsLearning(true)}
            className={`flex h-14 items-center gap-1 rounded-2xl bg-amber-300 px-3 text-lg font-extrabold text-amber-950 shadow-md active:scale-95 ${inventory === 0 && !isCreative ? 'beckon' : ''}`}
          >
            <PlusIcon />
            {strings.earn}
          </button>
        </div>
        {guide ? <GuideBar guide={guide} /> : <Hotbar onOpenShop={openShop} />}
      </div>
      {feeding && <FeedingRound animal={feeding} />}
      {hatching && <LearningRound egg={hatching} onClose={closeEgg} />}
      {isLearning && <LearningRound onClose={closeLearning} />}
      {isChoosing && <BuildsPanel onClose={closeBuilds} onMove={openMoving} onModels={openModels} />}
      {isPicking && <GuidePanel onClose={closeModels} />}
      <GuideDone />
      {isMoving && <TownPanel onClose={closeMoving} />}
      {isShopping && <ShopPanel onClose={closeShop} onEarn={earnFromShop} />}
      {isParentOpen && <ParentPanel onClose={closeParent} />}
    </div>
  );
}
