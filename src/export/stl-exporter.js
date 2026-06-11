import state from '../core/state.js';

/**
 * 导出 ASCII STL 网格模型
 * 优化：使用数组 push + join 替代字符串拼接，减少内存开销
 */
export function fastExportGridSTL() {
  if (!state.lastProcessedData) return;

  const { cols, rows, pSize, activeMap } = state.lastProcessedData;
  const gridW = parseFloat(document.getElementById('grid-width')?.value) || 1.0;
  const baseThick = pSize;
  const S = pSize + gridW;

  // 使用数组收集所有 facet，最后 join
  const facets = [];
  facets.push("solid watertight_character_mesh\n");

  function writeBox(xA, yA, zA, xB, yB, zB) {
    const xMin = Math.min(xA, xB);
    const xMax = Math.max(xA, xB);
    const yMin = Math.min(yA, yB);
    const yMax = Math.max(yA, yB);
    const zMin = Math.min(zA, zB);
    const zMax = Math.max(zA, zB);

    const p = [
      [xMin, yMin, zMin], [xMax, yMin, zMin], [xMax, yMax, zMin], [xMin, yMax, zMin],
      [xMin, yMin, zMax], [xMax, yMin, zMax], [xMax, yMax, zMax], [xMin, yMax, zMax]
    ];

    const faceDefs = [
      { n: [0, 0, -1], f: [[0, 3, 2], [0, 2, 1]] },
      { n: [0, 0, 1],  f: [[4, 5, 6], [4, 6, 7]] },
      { n: [0, -1, 0], f: [[0, 1, 5], [0, 5, 4]] },
      { n: [1, 0, 0],  f: [[1, 2, 6], [1, 6, 5]] },
      { n: [0, 1, 0],  f: [[2, 3, 7], [2, 7, 6]] },
      { n: [-1, 0, 0], f: [[3, 0, 4], [3, 4, 7]] }
    ];

    for (let face of faceDefs) {
      const nx = face.n[0], ny = face.n[1], nz = face.n[2];
      for (let tri of face.f) {
        facets.push(
          `  facet normal ${nx} ${ny} ${nz}\n` +
          `    outer loop\n` +
          `      vertex ${p[tri[0]][0].toFixed(3)} ${p[tri[0]][1].toFixed(3)} ${p[tri[0]][2].toFixed(3)}\n` +
          `      vertex ${p[tri[1]][0].toFixed(3)} ${p[tri[1]][1].toFixed(3)} ${p[tri[1]][2].toFixed(3)}\n` +
          `      vertex ${p[tri[2]][0].toFixed(3)} ${p[tri[2]][1].toFixed(3)} ${p[tri[2]][2].toFixed(3)}\n` +
          `    endloop\n` +
          `  endfacet\n`
        );
      }
    }
  }

  // 竖线格栅
  for (let c = 0; c <= cols; c++) {
    for (let r = 0; r < rows; r++) {
      let exist = false;
      if (c === 0) {
        if (activeMap[r][0]) exist = true;
      } else if (c === cols) {
        if (activeMap[r][cols - 1]) exist = true;
      } else {
        if (activeMap[r][c - 1] || activeMap[r][c]) exist = true;
      }

      if (exist) {
        const xMin = c * S;
        const xMax = c * S + gridW;
        const yTop = -r * S;
        const yBottom = -(r * S + S + gridW);
        writeBox(xMin, yTop, 0, xMax, yBottom, baseThick);
      }
    }
  }

  // 横线格栅
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c < cols; c++) {
      let exist = false;
      if (r === 0) {
        if (activeMap[0][c]) exist = true;
      } else if (r === rows) {
        if (activeMap[rows - 1][c]) exist = true;
      } else {
        if (activeMap[r - 1][c] || activeMap[r][c]) exist = true;
      }

      if (exist) {
        const yTop = -r * S;
        const yBottom = -(r * S + gridW);
        const xLeft = c * S;
        const xRight = (c * S + S + gridW);
        writeBox(xLeft, yTop, 0, xRight, yBottom, baseThick);
      }
    }
  }

  facets.push("endsolid watertight_character_mesh\n");

  // 一次性拼接
  const stlText = facets.join('');

  // 下载
  const projName = (document.getElementById('image-name')?.value || '精准格栅模型').trim();
  const blob = new Blob([stlText], { type: 'text/plain' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${projName}_${cols}x${rows}_内径精准版.stl`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
