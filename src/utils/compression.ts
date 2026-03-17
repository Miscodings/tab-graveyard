import LZString from 'lz-string';

/** Compress text using LZ-string UTF16 (safe for string storage). */
export function compress(text: string): string {
  return LZString.compressToUTF16(text);
}

/** Decompress text compressed with compress(). */
export function decompress(compressed: string): string {
  return LZString.decompressFromUTF16(compressed) ?? '';
}
