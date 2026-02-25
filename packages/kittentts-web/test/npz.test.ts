import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { parseVoicesNpz } from "../src/npz";

describe("npz parser", () => {
  it("loads 2D float32 voice arrays from npz", () => {
    const bella = makeNpyFloat32([2, 3], [0.1, 0.2, 0.3, 1.1, 1.2, 1.3]);
    const jasper = makeNpyFloat32([1, 3], [2.1, 2.2, 2.3]);
    const archive = zipSync({
      "Bella.npy": bella,
      "expr-voice-2-f.npy": jasper
    });

    const table = parseVoicesNpz(archive);

    expect(Object.keys(table).sort()).toEqual(["Bella", "expr-voice-2-f"]);
    expect(table.Bella?.rows).toBe(2);
    expect(table.Bella?.cols).toBe(3);
    const bellaValues = Array.from(table.Bella?.values ?? []);
    const expectedBella = [0.1, 0.2, 0.3, 1.1, 1.2, 1.3];
    expect(bellaValues).toHaveLength(expectedBella.length);
    bellaValues.forEach((value, idx) => {
      expect(value).toBeCloseTo(expectedBella[idx] ?? 0, 6);
    });

    const jasperValues = Array.from(table["expr-voice-2-f"]?.values ?? []);
    const expectedJasper = [2.1, 2.2, 2.3];
    expect(jasperValues).toHaveLength(expectedJasper.length);
    jasperValues.forEach((value, idx) => {
      expect(value).toBeCloseTo(expectedJasper[idx] ?? 0, 6);
    });
  });

  it("throws when no npy entries are present", () => {
    const archive = zipSync({ "notes.txt": Uint8Array.from([1, 2, 3]) });
    expect(() => parseVoicesNpz(archive)).toThrow("No .npy voice arrays found");
  });
});

function makeNpyFloat32(shape: [number, number], values: number[]): Uint8Array {
  const dataBytes = values.length * 4;
  if (shape[0] * shape[1] !== values.length) {
    throw new Error("Shape does not match values length.");
  }

  const preambleLength = 10;
  const shapeLiteral = `(${shape[0]}, ${shape[1]})`;
  let header = `{'descr': '<f4', 'fortran_order': False, 'shape': ${shapeLiteral}, }`;
  while ((preambleLength + header.length + 1) % 16 !== 0) {
    header += " ";
  }
  header += "\n";

  const headerBytes = new TextEncoder().encode(header);
  const out = new Uint8Array(preambleLength + headerBytes.length + dataBytes);

  out[0] = 0x93;
  out[1] = 0x4e;
  out[2] = 0x55;
  out[3] = 0x4d;
  out[4] = 0x50;
  out[5] = 0x59;
  out[6] = 1;
  out[7] = 0;

  const view = new DataView(out.buffer);
  view.setUint16(8, headerBytes.length, true);
  out.set(headerBytes, preambleLength);

  let offset = preambleLength + headerBytes.length;
  for (const value of values) {
    view.setFloat32(offset, value, true);
    offset += 4;
  }

  return out;
}
