/**
 * Minimal pure-TypeScript ISO/IEC 18004 QR Code matrix generator
 * (Byte mode, Error Correction Level M, Versions 1–6) used to render a crisp,
 * standards-compliant inline SVG QR graphic with zero external dependencies.
 */

interface QrVersionSpec {
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: number;
  alignment: readonly number[];
}

const VERSION_SPECS: Record<number, QrVersionSpec> = {
  1: { size: 21, dataCodewords: 16, ecPerBlock: 10, blocks: 1, alignment: [] },
  2: { size: 25, dataCodewords: 28, ecPerBlock: 16, blocks: 1, alignment: [6, 18] },
  3: { size: 29, dataCodewords: 44, ecPerBlock: 26, blocks: 1, alignment: [6, 22] },
  4: { size: 33, dataCodewords: 64, ecPerBlock: 18, blocks: 2, alignment: [6, 26] },
  5: { size: 37, dataCodewords: 86, ecPerBlock: 24, blocks: 2, alignment: [6, 30] },
  6: { size: 41, dataCodewords: 108, ecPerBlock: 16, blocks: 4, alignment: [6, 34] },
};

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisTables() {
  let value = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = value;
    GF_LOG[value] = i;
    value <<= 1;
    if (value & 0x100) value ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildGeneratorPoly(degree: number): Uint8Array {
  let poly: number[] = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return Uint8Array.from(poly);
}

function computeEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const generator = buildGeneratorPoly(ecCount);
  const buffer = new Uint8Array(data.length + ecCount);
  buffer.set(data, 0);

  for (let i = 0; i < data.length; i++) {
    const factor = buffer[i];
    if (factor === 0) continue;
    for (let j = 1; j < generator.length; j++) {
      buffer[i + j] ^= gfMul(generator[j], factor);
    }
  }

  return buffer.slice(data.length);
}

function selectVersion(byteLength: number): number {
  for (let version = 1; version <= 6; version++) {
    // Byte mode header: 4 bits mode + 8 bits length + payload + 4 bits terminator (worst-case overhead = 2 bytes).
    if (byteLength + 2 <= VERSION_SPECS[version].dataCodewords) {
      return version;
    }
  }
  throw new Error(`QR payload (${byteLength} bytes) exceeds supported Version 6-M capacity.`);
}

function encodeDataCodewords(bytes: Uint8Array, totalData: number): Uint8Array {
  const bits: number[] = [];
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) {
      bits.push((value >>> i) & 1);
    }
  };

  // Mode indicator 0100 (Byte mode), 8-bit character count indicator (Versions 1–9).
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const byte of bytes) {
    pushBits(byte, 8);
  }

  const capacityBits = totalData * 8;
  const terminator = Math.min(4, capacityBits - bits.length);
  pushBits(0, terminator);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const codewords = new Uint8Array(totalData);
  let idx = 0;
  for (let i = 0; i < bits.length && idx < totalData; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b++) {
      val = (val << 1) | bits[i + b];
    }
    codewords[idx++] = val;
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (idx < totalData) {
    codewords[idx++] = padBytes[padIdx % 2];
    padIdx++;
  }

  return codewords;
}

function interleaveWithEcc(data: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const blockSize = Math.floor(spec.dataCodewords / spec.blocks);
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];

  for (let b = 0; b < spec.blocks; b++) {
    const slice = data.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    ecBlocks.push(computeEcc(slice, spec.ecPerBlock));
  }

  const out: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      out.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      out.push(ecBlocks[b][i]);
    }
  }

  return Uint8Array.from(out);
}

function computeFormatBits(maskPattern: number): number {
  // Error correction level M = 00 in ISO/IEC 18004 format information.
  const data = (0b00 << 3) | (maskPattern & 0b111);
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function placeFinder(
  modules: boolean[][],
  reserved: boolean[][],
  top: number,
  left: number,
  size: number,
): void {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = top + r;
      const cc = left + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const isDark =
        inOuter &&
        (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      modules[rr][cc] = isDark;
      reserved[rr][cc] = true;
    }
  }
}

function placeAlignment(
  modules: boolean[][],
  reserved: boolean[][],
  centerR: number,
  centerC: number,
): void {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const isDark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
      modules[centerR + r][centerC + c] = isDark;
      reserved[centerR + r][centerC + c] = true;
    }
  }
}

function writeFormatInfo(
  modules: boolean[][],
  size: number,
  formatBits: number,
): void {
  const bitAt = (index: number) => ((formatBits >>> index) & 1) === 1;

  // Around top-left finder
  for (let i = 0; i <= 5; i++) modules[8][i] = bitAt(14 - i);
  modules[8][7] = bitAt(8);
  modules[8][8] = bitAt(7);
  modules[7][8] = bitAt(6);
  for (let i = 9; i <= 14; i++) modules[14 - i][8] = bitAt(14 - i);

  // Bottom-left and top-right edges
  for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = bitAt(14 - i);
  for (let i = 7; i < 15; i++) modules[8][size - 15 + i] = bitAt(14 - i);
}

function maskMatches(pattern: number, row: number, col: number): boolean {
  switch (pattern) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function scorePenalty(modules: boolean[][]): number {
  const size = modules.length;
  let penalty = 0;

  // Rule 1: horizontal and vertical runs >= 5
  for (let r = 0; r < size; r++) {
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  for (let c = 0; c < size; c++) {
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 solid blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (
        v === modules[r][c + 1] &&
        v === modules[r + 1][c] &&
        v === modules[r + 1][c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 4: dark module balance around 50%
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) dark++;
    }
  }
  const pct = (dark * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

/** Generate a standards-compliant QR code boolean matrix (true = dark module). */
export function buildQrMatrix(payload: string): boolean[][] {
  const bytes = new TextEncoder().encode(payload);
  const version = selectVersion(bytes.length);
  const spec = VERSION_SPECS[version];
  const { size } = spec;

  const data = encodeDataCodewords(bytes, spec.dataCodewords);
  const stream = interleaveWithEcc(data, spec);

  const baseModules: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false),
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false),
  );

  // Finder patterns + separators
  placeFinder(baseModules, reserved, 0, 0, size);
  placeFinder(baseModules, reserved, 0, size - 7, size);
  placeFinder(baseModules, reserved, size - 7, 0, size);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    baseModules[6][i] = dark;
    reserved[6][i] = true;
    baseModules[i][6] = dark;
    reserved[i][6] = true;
  }

  // Alignment patterns (skipping finder overlaps)
  for (const r of spec.alignment) {
    for (const c of spec.alignment) {
      if (reserved[r][c]) continue;
      placeAlignment(baseModules, reserved, r, c);
    }
  }

  // Reserve format info strips + fixed dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8][i] = true;
  }
  for (let i = size - 7; i < size; i++) {
    reserved[i][8] = true;
  }
  baseModules[4 * version + 9][8] = true;
  reserved[4 * version + 9][8] = true;

  // Zigzag module placement from bottom-right upward
  let bitIndex = 0;
  const totalBits = stream.length * 8;
  let upward = true;

  for (let rightCol = size - 1; rightCol > 0; rightCol -= 2) {
    if (rightCol === 6) rightCol--;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const col = rightCol - dx;
        if (reserved[row][col]) continue;
        const dark =
          bitIndex < totalBits
            ? ((stream[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) === 1
            : false;
        baseModules[row][col] = dark;
        bitIndex++;
      }
    }
    upward = !upward;
  }

  // Evaluate all 8 mask patterns and select the lowest visual penalty
  let bestMatrix = baseModules;
  let bestPenalty = Number.POSITIVE_INFINITY;

  for (let pattern = 0; pattern < 8; pattern++) {
    const candidate = baseModules.map((row) => row.slice());
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && maskMatches(pattern, r, c)) {
          candidate[r][c] = !candidate[r][c];
        }
      }
    }
    writeFormatInfo(candidate, size, computeFormatBits(pattern));
    const penalty = scorePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMatrix = candidate;
    }
  }

  return bestMatrix;
}

/**
 * Convert a QR boolean matrix into a single compact SVG path string (`M x y h1v1h-1z`)
 * for razor-sharp rendering without thousands of DOM `<rect>` nodes.
 */
export function qrMatrixToSvgPath(matrix: boolean[][]): string {
  const parts: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r];
    let runStart = -1;
    for (let c = 0; c <= row.length; c++) {
      const dark = c < row.length && row[c];
      if (dark && runStart === -1) {
        runStart = c;
      } else if (!dark && runStart !== -1) {
        const width = c - runStart;
        parts.push(`M${runStart} ${r}h${width}v1h-${width}z`);
        runStart = -1;
      }
    }
  }
  return parts.join("");
}
