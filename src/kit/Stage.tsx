import { Canvas, useFrame } from '@react-three/fiber';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';

type Props = { paused: boolean; ready: () => void; fallback: () => void; children: ReactNode };

class Boundary extends Component<Props> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fallback(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function FirstFrame({ ready }: Pick<Props, 'ready'>) {
  const shown = useRef(false);
  useFrame(() => {
    if (shown.current) return;
    shown.current = true;
    requestAnimationFrame(ready);
  });
  return null;
}

export function Stage(props: Props) {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return <Boundary {...props}>
    <Canvas dpr={[1, 1.6]} frameloop={!visible ? 'never' : props.paused ? 'demand' : 'always'}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', props.fallback);
        gl.domElement.addEventListener('webglcontextrestored', props.ready);
      }}>
      <color attach="background" args={['#050308']} />
      {props.children}
      <FirstFrame ready={props.ready} />
    </Canvas>
  </Boundary>;
}
