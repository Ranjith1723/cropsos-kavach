import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import './fields.css';

export function FieldScene({
  title,
  view,
  place,
  children,
}: {
  title: string;
  view: string;
  place: string;
  children: React.ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const storm = view === 'kavach';
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    let frame = 0,
      last = 0,
      active = true,
      time = 0;
    function resize() {
      const ratio = Math.min(devicePixelRatio, 1.6);
      el.width = el.clientWidth * ratio;
      el.height = el.clientHeight * ratio;
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    const rand = (i: number) => Math.abs(Math.sin(i * 173.3 + 7.1) * 1229) % 1;
    function draw(t: number) {
      if (!paused && active) frame = requestAnimationFrame(draw);
      if (t - last < 40 && last && !paused) return;
      time += Math.min(60, t - last) / 1000;
      last = t;
      const w = el.clientWidth,
        h = el.clientHeight;
      const c = ctx!;
      c.clearRect(0, 0, w, h);
      const wind = storm ? 2.7 : 1;
      // Each stem bends around the root. Travelling gusts vary by depth and position.
      for (let i = 0; i < Math.min(w * 0.58, 580); i++) {
        const x = rand(i) * w,
          depth = rand(i + 1101);
        const len = (18 + depth * 62) * (0.7 + rand(i + 1301) * 0.5);
        const gust =
          Math.sin(time * wind * 1.8 - x * 0.014 + depth) * 0.12 + Math.sin(time * 2.8 - x * 0.027) * 0.05;
        const tip = x + len * ((0.18 + gust) * wind + rand(i + 2201) * 0.31 - 0.16);
        const y = h - len + 12 + Math.abs(tip - x) * 0.25;
        c.fillStyle =
          'hsla(' +
          (70 + depth * 26) +
          ',55%,' +
          (15 + rand(i + 1901) * 30) +
          '%,' +
          (0.34 + depth * 0.55) +
          ')';
        c.beginPath();
        c.moveTo(x - 2, h);
        c.quadraticCurveTo(x - 3, y + len * 0.32, tip, y);
        c.quadraticCurveTo(x + 3, y + len * 0.4, x + 2, h);
        c.fill();
      }
      for (let i = 0; i < (storm ? 170 : 32); i++) {
        const d = rand(i + 17),
          x = (rand(i) * w + time * (storm ? 134 : 8) * (1 + d)) % (w + 30);
        const y = (rand(i + 238) * h + time * (storm ? 370 : 3) * (1 + d)) % h;
        if (storm) {
          c.strokeStyle = 'rgba(221,243,255,' + (0.14 + d * 0.3) + ')';
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 5 * d, y + 14 * d);
          c.stroke();
        } else {
          c.fillStyle = 'rgba(255,244,167,' + (0.28 + 0.25 * Math.sin(time + i)) + ')';
          c.beginPath();
          c.arc(x, y + Math.sin(time + i) * 8, d * 2.3, 0, 7);
          c.fill();
        }
      }
    }
    const size = new ResizeObserver(() => {
      resize();
      if (paused) draw(performance.now());
    });
    size.observe(el);
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (active) draw(performance.now());
    });
    observer.observe(el);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
    };
  }, [storm, paused, view]);
  const image = storm
    ? 'storm-shield'
    : ['cropsos', 'recovery', 'expertPortal'].includes(view)
      ? 'crop-healthy'
      : 'hero-farm';
  return (
    <section className={'field-scene ' + (paused ? 'quiet' : '')} key={view}>
      <img src={'/images/' + image + '.jpg'} alt="" />
      <canvas ref={canvas} aria-hidden="true" />
      <div>
        <small>{place}</small>
        <h1>{title}</h1>
        {children}
      </div>
      <button aria-label={paused ? 'Play animation' : 'Pause animation'} onClick={() => setPaused(!paused)}>
        {paused ? <Play size={16} /> : <Pause size={16} />}
      </button>
    </section>
  );
}
