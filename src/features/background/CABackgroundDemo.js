import React, { useState } from 'react';
import CABackground from './CABackground';

/**
 * Demo component showing how to use CABackground in another React app
 *
 * Usage example for embedding in your own app:
 *
 * ```jsx
 * import { CABackground } from 'features/background';
 *
 * function MyApp() {
 *   return (
 *     <div style={{ position: 'relative', minHeight: '100vh' }}>
 *       <CABackground
 *         width={150}
 *         height={100}
 *         cellSize={6}
 *         rule="B3/S23"
 *         aliveColor="rgba(66, 153, 225, 0.3)"
 *         deadColor="transparent"
 *       />
 *       <main style={{ position: 'relative', zIndex: 1 }}>
 *         {/* Your app content here */}
 *       </main>
 *     </div>
 *   );
 * }
 * ```
 */
const CABackgroundDemo = () => {
  const [enabled, setEnabled] = useState(true);
  const [rule, setRule] = useState('B3/S23');
  const [neighborhood, setNeighborhood] = useState('MOORE');

  const presetRules = [
    { name: "Conway's Life", rule: 'B3/S23' },
    { name: 'HighLife', rule: 'B36/S23' },
    { name: 'Day & Night', rule: 'B3678/S34678' },
    { name: 'Seeds', rule: 'B2/S' },
    { name: 'Maze', rule: 'B3/S12345' },
    { name: 'Coral', rule: 'B3/S45678' },
  ];

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        padding: '2rem',
        background: '#1a1a2e',
        color: '#eee',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {/* The CA background - runs during idle time only */}
      <CABackground
        width={Math.floor(window.innerWidth / 8)}
        height={Math.floor(window.innerHeight / 8)}
        cellSize={8}
        density={0.25}
        rule={rule}
        neighborhood={neighborhood}
        shouldWrap={true}
        aliveColor="rgba(100, 180, 255, 0.4)"
        deadColor="transparent"
        enabled={enabled}
        restartOnStable={true}
        stableRestartDelay={3000}
      />

      {/* Main content - unaffected by background */}
      <main style={{ position: 'relative', zIndex: 1, maxWidth: '600px' }}>
        <h1 style={{ marginBottom: '1rem' }}>CA Background Demo</h1>

        <p style={{ marginBottom: '1.5rem', opacity: 0.8, lineHeight: 1.6 }}>
          This demonstrates using a cellular automaton as a background. The CA
          calculation only runs during browser idle time using{' '}
          <code>requestIdleCallback</code>, so it won't affect your app's
          performance.
        </p>

        <div
          style={{
            background: 'rgba(255,255,255,0.1)',
            padding: '1.5rem',
            borderRadius: '8px',
            marginBottom: '1rem',
          }}
        >
          <h3 style={{ marginBottom: '1rem' }}>Controls</h3>

          <label style={{ display: 'block', marginBottom: '1rem' }}>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              style={{ marginRight: '0.5rem' }}
            />
            Enable CA Background
          </label>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>
              Rule:
            </label>
            <select
              value={rule}
              onChange={(e) => setRule(e.target.value)}
              style={{ padding: '0.5rem', borderRadius: '4px' }}
            >
              {presetRules.map((preset) => (
                <option key={preset.rule} value={preset.rule}>
                  {preset.name} ({preset.rule})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>
              Neighborhood:
            </label>
            <select
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              style={{ padding: '0.5rem', borderRadius: '4px' }}
            >
              <option value="MOORE">Moore (8 neighbors)</option>
              <option value="VONNEUMANN">von Neumann (4 neighbors)</option>
              <option value="HEXAGONAL">Hexagonal (6 neighbors)</option>
            </select>
          </div>
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.1)',
            padding: '1.5rem',
            borderRadius: '8px',
          }}
        >
          <h3 style={{ marginBottom: '1rem' }}>Performance Notes</h3>
          <ul style={{ lineHeight: 1.8, opacity: 0.8 }}>
            <li>CA updates only during browser idle periods</li>
            <li>If your app is busy, the background simply pauses</li>
            <li>Rendering uses requestAnimationFrame for smoothness</li>
            <li>Auto-restarts with new random state when CA stabilizes</li>
          </ul>
        </div>
      </main>
    </div>
  );
};

export default CABackgroundDemo;
