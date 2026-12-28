import { useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { Stage } from '../kit/Stage';
import { plushie } from '../looks/plush';
import { Bars } from './Bars';
import { Board } from './Board';
import { Figure } from './Figure';
import { Rig } from './Rig';
import { Ride } from './ride';
import { Studio, useShot } from './Studio';
import { stance } from './styles';

function Scene({ paused }: { paused: boolean }) {
  const ride = useMemo(() => new Ride(['snap', 'layback', 'carve', 'five', 'stall', 'arch'], .48), []);
  const shot = useShot();
  const { board, build, swap } = plushie;
  return <>
    <Studio ride={ride} shot={shot} style={stance}>
      <Figure style={stance} build={build} swap={swap} board={board}>
        <Board {...board} />
      </Figure>
    </Studio>
    <Rig ride={ride} still={paused} />
    <Bars ride={ride} shot={shot} block={0} preview={false} still={paused} />
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={.8} luminanceThreshold={.12} luminanceSmoothing={.3} radius={.72} />
      <Vignette offset={.25} darkness={.5} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  </>;
}

export function mount(container: HTMLElement, ready: () => void, fallback: () => void) {
  const root = createRoot(container);
  return (paused: boolean) => root.render(
    <Stage paused={paused} ready={ready} fallback={fallback}>
      <Scene paused={paused} />
    </Stage>
  );
}
