const scene = document.querySelector<HTMLElement>('#scene')!;
const motion = document.querySelector<HTMLButtonElement>('#motion')!;
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let paused = preference.matches;

function setPaused(value: boolean) {
  paused = value;
  motion.classList.toggle('paused', paused);
  motion.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  motion.title = motion.getAttribute('aria-label')!;
}

async function start() {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return;
  probe.getExtension('WEBGL_lose_context')?.loseContext();

  const { mount } = await import('./surf/surf');
  const render = mount(scene, () => {
    scene.classList.add('ready');
    motion.hidden = false;
  }, () => {
    scene.classList.remove('ready');
    motion.hidden = true;
  });
  function update(value: boolean) {
    setPaused(value);
    render(paused);
  }
  motion.addEventListener('click', () => update(!paused));
  preference.addEventListener('change', () => update(preference.matches));
  update(preference.matches);
}

start().catch(error => console.error('Unable to start the surf scene', error));
