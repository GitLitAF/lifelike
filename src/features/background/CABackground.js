import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useIdleCallback } from 'hooks/useIdleCallback';

/**
 * Neighborhoods for CA rules
 */
const NEIGHBORHOODS = {
  MOORE: {
    coords: [
      [-1, -1], [0, -1], [1, -1],
      [-1, 0],          [1, 0],
      [-1, 1],  [0, 1], [1, 1],
    ],
  },
  VONNEUMANN: {
    coords: [[-1, 0], [1, 0], [0, -1], [0, 1]],
  },
  HEXAGONAL: {
    coords: [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]],
  },
};

/**
 * Parse a rule string like "B3/S23" into born/survive arrays
 */
const parseRule = (ruleString) => {
  const born = Array(9).fill(false);
  const survive = Array(9).fill(false);

  const match = ruleString.match(/B([0-8]*)\/?S([0-8]*)/i);
  if (match) {
    match[1].split('').forEach((n) => (born[parseInt(n)] = true));
    match[2].split('').forEach((n) => (survive[parseInt(n)] = true));
  }

  return { born, survive };
};

/**
 * Create a random initial cell grid
 */
const createRandomCells = (width, height, density = 0.3) => {
  const cells = [];
  for (let x = 0; x < width; x++) {
    cells[x] = [];
    for (let y = 0; y < height; y++) {
      cells[x][y] = Math.random() < density ? 1 : 0;
    }
  }
  return cells;
};

/**
 * Calculate next generation of cells
 */
const getNextCells = (cells, width, height, born, survive, shouldWrap, neighborhood) => {
  const newCells = [];
  let didChange = false;
  const coords = neighborhood.coords;
  const coordCount = coords.length;

  for (let x = 0; x < width; x++) {
    newCells[x] = [];
    for (let y = 0; y < height; y++) {
      let neighborCount = 0;

      for (let i = 0; i < coordCount; i++) {
        let _x = x + coords[i][0];
        let _y = y + coords[i][1];

        if (shouldWrap) {
          if (_x < 0) _x = width + _x;
          else if (_x >= width) _x = _x - width;
          if (_y < 0) _y = height + _y;
          else if (_y >= height) _y = _y - height;
        } else {
          if (_x < 0 || _x >= width || _y < 0 || _y >= height) continue;
        }

        neighborCount += cells[_x][_y];
      }

      if (cells[x][y] === 0 && born[neighborCount]) {
        newCells[x][y] = 1;
        didChange = true;
      } else if (cells[x][y] === 1 && !survive[neighborCount]) {
        newCells[x][y] = 0;
        didChange = true;
      } else {
        newCells[x][y] = cells[x][y];
      }
    }
  }

  return { cells: newCells, didChange };
};

/**
 * Draw cells to canvas
 */
const drawCells = (ctx, cells, width, height, px, aliveColor, deadColor) => {
  ctx.fillStyle = deadColor;
  ctx.fillRect(0, 0, width * px, height * px);

  ctx.fillStyle = aliveColor;
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (cells[x][y]) {
        ctx.fillRect(x * px, y * px, px, px);
      }
    }
  }
};

/**
 * CABackground - A lightweight, idle-scheduled cellular automaton background
 *
 * This component renders a CA that only computes during browser idle time,
 * making it suitable as a background for other React applications without
 * impacting performance.
 */
const CABackground = ({
  // Grid configuration
  width = 100,
  height = 100,
  cellSize = 5,
  density = 0.3,

  // Rule configuration (Conway's Game of Life by default)
  rule = 'B3/S23',
  neighborhood = 'MOORE',
  shouldWrap = true,

  // Appearance
  aliveColor = 'rgba(100, 200, 100, 0.8)',
  deadColor = 'rgba(0, 0, 0, 0)',

  // Behavior
  enabled = true,
  restartOnStable = true,
  stableRestartDelay = 2000,

  // Style
  style = {},
  className = '',
}) => {
  const canvasRef = useRef(null);
  const cellsRef = useRef(null);
  const pendingRenderRef = useRef(false);
  const stableCountRef = useRef(0);
  const restartTimeoutRef = useRef(null);

  // Parse rule into born/survive arrays
  const { born, survive } = useMemo(() => parseRule(rule), [rule]);
  const neighborhoodConfig = useMemo(() => NEIGHBORHOODS[neighborhood] || NEIGHBORHOODS.MOORE, [neighborhood]);

  // Initialize cells
  useEffect(() => {
    cellsRef.current = createRandomCells(width, height, density);
    pendingRenderRef.current = true;
    stableCountRef.current = 0;
  }, [width, height, density]);

  // Render function using requestAnimationFrame
  const render = useCallback(() => {
    if (!pendingRenderRef.current || !canvasRef.current || !cellsRef.current) return;

    const ctx = canvasRef.current.getContext('2d', { alpha: true });
    drawCells(ctx, cellsRef.current, width, height, cellSize, aliveColor, deadColor);
    pendingRenderRef.current = false;
  }, [width, height, cellSize, aliveColor, deadColor]);

  // Schedule render on animation frame
  useEffect(() => {
    let frameId;
    const loop = () => {
      render();
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [render]);

  // Restart function for when CA becomes stable
  const restart = useCallback(() => {
    cellsRef.current = createRandomCells(width, height, density);
    pendingRenderRef.current = true;
    stableCountRef.current = 0;
  }, [width, height, density]);

  // Idle callback for CA calculation
  const onIdle = useCallback(
    (deadline) => {
      if (!cellsRef.current) return;

      // Only compute if we have idle time
      const minTime = 2; // ms minimum idle time to do work
      if (deadline.timeRemaining() < minTime && !deadline.didTimeout) return;

      const result = getNextCells(
        cellsRef.current,
        width,
        height,
        born,
        survive,
        shouldWrap,
        neighborhoodConfig
      );

      cellsRef.current = result.cells;
      pendingRenderRef.current = true;

      // Handle stable state
      if (!result.didChange) {
        stableCountRef.current++;
        if (restartOnStable && stableCountRef.current > 5) {
          // Clear any existing timeout
          if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
          }
          // Restart after delay
          restartTimeoutRef.current = setTimeout(restart, stableRestartDelay);
        }
      } else {
        stableCountRef.current = 0;
      }
    },
    [width, height, born, survive, shouldWrap, neighborhoodConfig, restartOnStable, stableRestartDelay, restart]
  );

  // Use idle callback for CA updates
  useIdleCallback(onIdle, { enabled });

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
    };
  }, []);

  const canvasStyle = useMemo(
    () => ({
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: -1,
      ...style,
    }),
    [style]
  );

  return (
    <canvas
      ref={canvasRef}
      width={width * cellSize}
      height={height * cellSize}
      style={canvasStyle}
      className={className}
    />
  );
};

CABackground.propTypes = {
  width: PropTypes.number,
  height: PropTypes.number,
  cellSize: PropTypes.number,
  density: PropTypes.number,
  rule: PropTypes.string,
  neighborhood: PropTypes.oneOf(['MOORE', 'VONNEUMANN', 'HEXAGONAL']),
  shouldWrap: PropTypes.bool,
  aliveColor: PropTypes.string,
  deadColor: PropTypes.string,
  enabled: PropTypes.bool,
  restartOnStable: PropTypes.bool,
  stableRestartDelay: PropTypes.number,
  style: PropTypes.object,
  className: PropTypes.string,
};

export default React.memo(CABackground);
