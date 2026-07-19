import { useEffect, useRef, useState } from 'react';

interface Line {
  id: number;
  html: string;   // always stored as HTML string; plain text lines are HTML-escaped
}

let lineIdCounter = 0;

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export default function App() {
  const [lines, setLines] = useState<Line[]>([
    { id: lineIdCounter++, html: escapeHtml('Start typing, or hit Import to load a .md / .txt file…') }
  ]);
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const [fontColor, setFontColor] = useState('#e8e8f0');
  const [fontSize, setFontSize] = useState(16);
  const [opacityPct, setOpacityPct] = useState(55);

  const notesRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);

  // ---- Import notes, preserving formatting -------------------------------

  const handleImport = async () => {
    const result = await window.ghostAPI.importNotes();
    if (!result) return;

    if (result.type === 'html') {
      // Markdown was rendered to HTML by the main process — split top-level
      // blocks (p, h1-h6, li, etc.) into separate highlightable lines
      // without losing bold/italic/lists/headers.
      const temp = document.createElement('div');
      temp.innerHTML = result.content;
      const newLines: Line[] = Array.from(temp.children).map((child) => ({
        id: lineIdCounter++,
        html: (child as HTMLElement).outerHTML
      }));
      setLines(newLines.length ? newLines : [{ id: lineIdCounter++, html: '' }]);
    } else {
      // Plain text — one line per source line, blank lines kept as spacers
      const newLines: Line[] = result.content.split('\n').map((text) => ({
        id: lineIdCounter++,
        html: text.length ? escapeHtml(text) : '&nbsp;'
      }));
      setLines(newLines);
    }

    setActiveLineIndex(0);
  };

  // ---- Manual line-advance (stand-in for voice-follow — see README) -----

  useEffect(() => {
    window.ghostAPI.onAdvanceLine((direction) => {
      setActiveLineIndex((prev) => {
        const next = Math.max(0, Math.min(lines.length - 1, prev + direction));
        return next;
      });
    });
  }, [lines.length]);

  useEffect(() => {
    lineRefs.current[activeLineIndex]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [activeLineIndex]);

  // ---- Editable notes: keep it simple, contenteditable per-line ---------
  // Typing directly edits the currently-displayed HTML for that line via
  // onBlur, so manual formatting from a paste isn't clobbered on every keystroke.

  const handleLineEdit = (index: number, el: HTMLDivElement) => {
    setLines((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], html: el.innerHTML };
      return copy;
    });
  };

  const panelStyle = {
    background: `rgba(15, 15, 20, ${opacityPct / 100})`
  };

  return (
    <div id="panel" style={panelStyle}>
      <div id="dragbar">
        <span id="dragdots">⋮⋮</span>
        <div id="controls">
          <button onClick={handleImport} title="Import .md/.txt notes">Import</button>

          <input
            type="color"
            value={fontColor}
            onChange={(e) => setFontColor(e.target.value)}
            title="Font color"
          />

          <input
            type="range"
            min={10}
            max={36}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            title="Font size"
          />

          <input
            type="range"
            min={15}
            max={100}
            value={opacityPct}
            onChange={(e) => setOpacityPct(Number(e.target.value))}
            title="Panel translucency"
          />

          <button onClick={() => window.ghostAPI.hideWindow()} title="Hide (Ctrl/Cmd+Shift+H)">
            Hide
          </button>
        </div>
      </div>

      <div id="notesWrap">
        <div id="notes" ref={notesRef} style={{ color: fontColor, fontSize: `${fontSize}px` }}>
          {lines.map((line, i) => (
            <div
              key={line.id}
              ref={(el) => { lineRefs.current[i] = el; }}
              className={`line${i === activeLineIndex ? ' active' : ''}`}
              contentEditable
              suppressContentEditableWarning
              onClick={() => setActiveLineIndex(i)}
              onBlur={(e) => handleLineEdit(i, e.currentTarget)}
              dangerouslySetInnerHTML={{ __html: line.html }}
            />
          ))}
        </div>
      </div>

      <div id="hint">
        Ctrl/Cmd+Shift+H: show/hide &nbsp;·&nbsp; Ctrl/Cmd+↓/↑: move highlighted line
      </div>

      <div id="resizeGrip" />
    </div>
  );
}
