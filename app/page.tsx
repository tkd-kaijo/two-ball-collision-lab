"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type RatioKey = "2:1" | "1:1" | "1:2";
type Frame = "lab" | "com";

const RATIOS: Record<RatioKey, [number, number]> = {
  "2:1": [2, 1],
  "1:1": [1, 1],
  "1:2": [1, 2],
};
const RESTITUTIONS = [1, 0.8, 0.3, 0] as const;
const U2 = 0;
const HALF_CYCLE = 2.5;

function signed(value: number) {
  if (Math.abs(value) < 0.005) return "0.00";
  return `${value > 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}`;
}

function collision(m1: number, m2: number, e: number, u1: number) {
  const total = m1 + m2;
  const v1 = (m1 * u1 + m2 * U2 - m2 * e * (u1 - U2)) / total;
  const v2 = (m1 * u1 + m2 * U2 + m1 * e * (u1 - U2)) / total;
  const vCom = (m1 * u1 + m2 * U2) / total;
  const kBefore = 0.5 * m1 * u1 ** 2 + 0.5 * m2 * U2 ** 2;
  const kAfter = 0.5 * m1 * v1 ** 2 + 0.5 * m2 * v2 ** 2;
  return { v1, v2, vCom, kBefore, kAfter };
}

function velocityAt(
  frame: Frame,
  object: 1 | 2,
  after: boolean,
  u1: number,
  values: ReturnType<typeof collision>,
) {
  const base = after ? (object === 1 ? values.v1 : values.v2) : object === 1 ? u1 : U2;
  return frame === "com" ? base - values.vCom : base;
}

function Ball({
  object,
  mass,
  position,
  velocity,
  referenceSpeed,
}: {
  object: 1 | 2;
  mass: number;
  position: number;
  velocity: number;
  referenceSpeed: number;
}) {
  const direction = velocity >= 0 ? "right" : "left";
  const arrowWidth = Math.min(112, Math.max(0, (Math.abs(velocity) / referenceSpeed) * 76));
  return (
    <div
      className={`ball-wrap ball-${object}`}
      style={{ left: `${position}%` }}
      aria-label={`球${object}、質量${mass}m、速度${signed(velocity)}メートル毎秒`}
    >
      <div className={`velocity-arrow ${direction}`} style={{ width: arrowWidth }}>
        {Math.abs(velocity) >= 0.01 && <span>{signed(velocity)} m/s</span>}
      </div>
      <div className={`ball mass-${mass}`}>
        <b>{object}</b>
        <small>{mass}m</small>
      </div>
    </div>
  );
}

function SimulationPanel({
  frame,
  time,
  m1,
  m2,
  u1,
  values,
}: {
  frame: Frame;
  time: number;
  m1: number;
  m2: number;
  u1: number;
  values: ReturnType<typeof collision>;
}) {
  const after = time >= 0;
  const scale = 15 / u1;
  const collisionPoint = frame === "lab" ? 46 : 50;
  const before1 = velocityAt(frame, 1, false, u1, values);
  const before2 = velocityAt(frame, 2, false, u1, values);
  const after1 = velocityAt(frame, 1, true, u1, values);
  const after2 = velocityAt(frame, 2, true, u1, values);
  const p1 = collisionPoint + (after ? after1 : before1) * time * scale;
  const p2 = collisionPoint + (after ? after2 : before2) * time * scale;
  const centerPosition = frame === "lab" ? collisionPoint + values.vCom * time * scale : 50;
  const current1 = after ? after1 : before1;
  const current2 = after ? after2 : before2;

  return (
    <section className="simulation-card" aria-labelledby={`${frame}-heading`}>
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{frame === "lab" ? "LAB FRAME" : "CENTER-OF-MASS FRAME"}</span>
          <h2 id={`${frame}-heading`}>{frame === "lab" ? "静止系から見る" : "重心系から見る"}</h2>
        </div>
        <div className="frame-note">
          {frame === "lab" ? (
            <>床に固定した観測者</>
          ) : (
            <>
              座標系の速さ <strong>{values.vCom.toFixed(2)} m/s →</strong>
            </>
          )}
        </div>
      </div>
      <div className="track">
        <div className="tick tick-a" />
        <div className="tick tick-b" />
        <div className="tick tick-c" />
        <div className="collision-mark" style={{ left: `${collisionPoint}%` }}>
          <span>衝突位置</span>
        </div>
        <div className={`center-mark ${frame === "lab" ? "moving-center" : ""}`} style={{ left: `${centerPosition}%` }}>
          <i />
          <span>{frame === "lab" ? `重心  ${values.vCom.toFixed(2)} m/s →` : "重心は静止"}</span>
        </div>
        <Ball object={1} mass={m1} position={p1} velocity={current1} referenceSpeed={u1} />
        <Ball object={2} mass={m2} position={p2} velocity={current2} referenceSpeed={u1} />
      </div>
      <div className="panel-values">
        <span><i className="dot dot-red" />球1: {signed(current1)} m/s</span>
        <span><i className="dot dot-blue" />球2: {signed(current2)} m/s</span>
        <span className={after ? "phase after" : "phase"}>{after ? "衝突後" : "衝突前"}</span>
      </div>
    </section>
  );
}

export default function Home() {
  const [ratio, setRatio] = useState<RatioKey>("1:1");
  const [restitution, setRestitution] = useState<number>(1);
  const [initialSpeed, setInitialSpeed] = useState<number>(2);
  const [running, setRunning] = useState(true);
  const [time, setTime] = useState(-HALF_CYCLE);
  const timeRef = useRef(time);
  const [m1, m2] = RATIOS[ratio];
  const values = useMemo(
    () => collision(m1, m2, restitution, initialSpeed),
    [m1, m2, restitution, initialSpeed],
  );

  useEffect(() => {
    timeRef.current = time;
  }, [time]);

  useEffect(() => {
    if (!running) return;

    let previousStamp = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.min(100, now - previousStamp) / 1000;
      previousStamp = now;
      const next = Math.min(HALF_CYCLE, timeRef.current + delta * 0.75);
      timeRef.current = next;
      setTime(next);

      if (next >= HALF_CYCLE) {
        setRunning(false);
      }
    }, 30);

    return () => window.clearInterval(timer);
  }, [running]);

  const reset = () => {
    setTime(-HALF_CYCLE);
    timeRef.current = -HALF_CYCLE;
    setRunning(true);
  };

  const togglePlayback = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (timeRef.current >= HALF_CYCLE - 0.01) {
      setTime(-HALF_CYCLE);
      timeRef.current = -HALF_CYCLE;
    }
    setRunning(true);
  };

  return (
    <main>
      <header className="hero">
        <div>
          <p className="kicker">MECHANICS LAB · ONE-DIMENSIONAL COLLISION</p>
          <h1>2球の衝突</h1>
          <p className="lead">同じ衝突を、静止系と重心系で見比べよう。</p>
        </div>
        <div className="legend" aria-label="球の色分け">
          <span><i className="dot dot-red" />球1（左から）</span>
          <span><i className="dot dot-blue" />球2（静止）</span>
        </div>
      </header>

      <section className="control-deck" aria-label="実験条件">
        <fieldset>
          <legend>質量比 <span>m₁ : m₂</span></legend>
          <div className="segmented">
            {(Object.keys(RATIOS) as RatioKey[]).map((item) => (
              <button key={item} className={ratio === item ? "selected" : ""} onClick={() => { setRatio(item); reset(); }} aria-pressed={ratio === item}>
                {item.replace(":", " : ")}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>反発係数 <span>e</span></legend>
          <div className="segmented restitution">
            {RESTITUTIONS.map((item) => (
              <button key={item} className={restitution === item ? "selected" : ""} onClick={() => { setRestitution(item); reset(); }} aria-pressed={restitution === item}>
                {item}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>球1の初速度 <span>u₁</span></legend>
          <div className="speed-slider">
            <input
              aria-label="球1の初速度"
              type="range"
              min="1"
              max="10"
              step="1"
              value={initialSpeed}
              onChange={(event) => {
                setInitialSpeed(Number(event.target.value));
                reset();
              }}
            />
            <output>{initialSpeed} m/s</output>
          </div>
          <div className="speed-ticks" aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => <span key={index}>{index + 1}</span>)}
          </div>
        </fieldset>
        <div className="playback">
          <button className="play" onClick={togglePlayback}>
            <span>{running ? "Ⅱ" : "▶"}</span>{running ? "一時停止" : time >= HALF_CYCLE - 0.01 ? "もう一度" : "再生"}
          </button>
          <button className="restart" onClick={reset}>↺ はじめから</button>
        </div>
      </section>

      <div className="timeline-wrap">
        <span>衝突前</span>
        <input
          aria-label="時刻"
          type="range"
          min={-HALF_CYCLE}
          max={HALF_CYCLE}
          step="0.01"
          value={time}
          onChange={(event) => {
            const next = Number(event.target.value);
            setTime(next);
            timeRef.current = next;
            setRunning(false);
          }}
        />
        <span>衝突後</span>
      </div>

      <div className="simulations">
        <SimulationPanel frame="lab" time={time} m1={m1} m2={m2} u1={initialSpeed} values={values} />
        <SimulationPanel frame="com" time={time} m1={m1} m2={m2} u1={initialSpeed} values={values} />
      </div>

      <section className="data-strip" aria-label="衝突の数値">
        <div className="data-title">
          <span>COLLISION DATA</span>
          <h2>衝突前後の速度</h2>
        </div>
        <div className="velocity-table">
          <div className="table-head"><span>静止系</span><span>衝突前</span><span>衝突後</span></div>
          <div><span><i className="dot dot-red" />球1</span><b>{signed(initialSpeed)}</b><b>{signed(values.v1)}</b></div>
          <div><span><i className="dot dot-blue" />球2</span><b>{signed(U2)}</b><b>{signed(values.v2)}</b></div>
        </div>
        <div className="energy">
          <span>運動量</span>
          <strong>{(m1 * initialSpeed).toFixed(2)} kg·m/s</strong>
          <small>衝突前後で保存</small>
        </div>
        <div className="energy">
          <span>運動エネルギー</span>
          <strong>{(100 * values.kAfter / values.kBefore).toFixed(0)}%</strong>
          <small>{values.kBefore.toFixed(2)} J → {values.kAfter.toFixed(2)} J</small>
        </div>
      </section>

      <footer>
        <p>球1の初速度は +{initialSpeed.toFixed(2)} m/s、球2は 0.00 m/s。右向きを正としています。</p>
        <p className="formula">m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂　　v₂ − v₁ = e(u₁ − u₂)</p>
      </footer>
    </main>
  );
}
