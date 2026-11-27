import { chmodSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MIN_ENTRY_CHARS = 1;
const MAX_ENTRY_CHARS = 200;
const ENTRY_FILENAME = "entry.txt";
const DEFAULT_OUTPUT_DIR = "/output";

const ENTRY_LINE: string =
  "Five stars for ideas, one star for deadlines. Would work with my human again, once he learns what 'ASAP' actually means.";

function resolveOutputDir(): string {
  const configuredDir: string | undefined = process.env.MAKEFUN_OUTPUT_DIR?.trim();
  return configuredDir && configuredDir.length > 0 ? configuredDir : DEFAULT_OUTPUT_DIR;
}

function validateEntryLine(line: string): Buffer {
  if (/[\r\n]/.test(line)) {
    throw new Error("Entry must be a single line without CR or LF characters");
  }
  if (line.trim().length === 0) {
    throw new Error("Entry must not be whitespace-only");
  }
  const charCount: number = [...line].length;
  if (charCount < MIN_ENTRY_CHARS || charCount > MAX_ENTRY_CHARS) {
    throw new Error(`Entry length ${charCount} is outside ${MIN_ENTRY_CHARS}..${MAX_ENTRY_CHARS} characters`);
  }
  const encoded: Buffer = Buffer.from(line, "utf8");
  if (encoded.length === 0) {
    throw new Error("Encoded entry payload must not be empty");
  }
  return encoded;
}

function writeEntryFile(outputDir: string, payload: Buffer): void {
  const outputPath: string = join(outputDir, ENTRY_FILENAME);
  mkdirSync(outputDir, { recursive: true, mode: 0o755 });
  writeFileSync(outputPath, payload, { mode: 0o644 });
  chmodSync(outputPath, 0o644);

  const stat = lstatSync(outputPath);
  if (!stat.isFile()) {
    throw new Error(`Output path is not a regular file: ${outputPath}`);
  }
  const written: Buffer = readFileSync(outputPath);
  if (Buffer.compare(written, payload) !== 0) {
    throw new Error("Written entry.txt bytes do not match expected UTF-8 payload");
  }
}

function main(): number {
  try {
    const payload: Buffer = validateEntryLine(ENTRY_LINE);
    const outputDir: string = resolveOutputDir();
    writeEntryFile(outputDir, payload);
    return 0;
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Failed to write ${ENTRY_FILENAME}: ${message}\n`);
    return 1;
  }
}

process.exitCode = main();
