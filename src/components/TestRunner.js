import React, { useEffect, useMemo, useState } from 'react';
import { testRun } from '../data/content';
import { prefersReducedMotion } from '../hooks/motion';

const COMMAND = 'npm test -- aidan';

// Flatten the suites into terminal lines so they can be revealed one at a time.
function buildLines(suites) {
  const lines = [];
  suites.forEach((suite) => {
    lines.push({ kind: 'file', text: suite.file });
    suite.tests.forEach((t) => lines.push({ kind: 'test', text: t }));
  });
  return lines;
}

const TestRunner = () => {
  const lines = useMemo(() => buildLines(testRun), []);
  const total = lines.filter((l) => l.kind === 'test').length;
  const instant = prefersReducedMotion();
  const [typed, setTyped] = useState(instant ? COMMAND.length : 0);
  const [shown, setShown] = useState(instant ? lines.length : 0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setTyped(COMMAND.length);
      setShown(lines.length);
      return undefined;
    }
    setTyped(0);
    setShown(0);
    let typedCount = 0;
    let shownCount = 0;
    let lineTimer;
    // Type the command, pause, then stream the results.
    const typeTimer = setInterval(() => {
      typedCount += 1;
      setTyped(typedCount);
      if (typedCount >= COMMAND.length) {
        clearInterval(typeTimer);
        setTimeout(() => {
          lineTimer = setInterval(() => {
            shownCount += 1;
            setShown(shownCount);
            if (shownCount >= lines.length) clearInterval(lineTimer);
          }, 130);
        }, 350);
      }
    }, 45);
    return () => {
      clearInterval(typeTimer);
      clearInterval(lineTimer);
    };
  }, [runId, lines.length]);

  const typing = typed < COMMAND.length;
  const done = shown >= lines.length;
  const passed = lines.slice(0, shown).filter((l) => l.kind === 'test').length;

  return (
    <section className="terminal" aria-label="Test results about Aidan">
      <div className="terminal-bar">
        <span className="dot dot-red" aria-hidden="true" />
        <span className="dot dot-yellow" aria-hidden="true" />
        <span className="dot dot-green" aria-hidden="true" />
        <button
          type="button"
          className="terminal-rerun"
          onClick={() => setRunId((id) => id + 1)}
          disabled={!done}
        >
          <span className="rerun-icon" aria-hidden="true">↻</span> Run again
        </button>
      </div>
      <p className="terminal-cmd">
        $ {COMMAND.slice(0, typed)}
        {typing && <span className="term-cursor" aria-hidden="true" />}
      </p>
      <ul className="terminal-lines">
        {lines.map((line, i) => (
          <li
            key={`${line.kind}-${line.text}`}
            className={`terminal-line terminal-${line.kind} ${i < shown ? 'is-shown' : ''}`}
          >
            {line.kind === 'file' ? (
              <>
                <span className="pass-badge">PASS</span> {line.text}
              </>
            ) : (
              <>
                <span className="check" aria-hidden="true">✓</span> {line.text}
              </>
            )}
          </li>
        ))}
      </ul>
      <p className="terminal-summary" aria-live="polite">
        {done ? (
          <>
            <span className="summary-pass">Tests: {total} passed</span>, {total} total
            <span className="term-cursor" aria-hidden="true" />
          </>
        ) : (
          <>
            Running… {passed}/{total}
          </>
        )}
      </p>
      <div className="terminal-progress" aria-hidden="true">
        <div className="terminal-progress-fill" style={{ transform: `scaleX(${passed / total})` }} />
      </div>
    </section>
  );
};

export default TestRunner;
