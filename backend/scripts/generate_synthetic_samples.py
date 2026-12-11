"""
Generates clearly labeled SYNTHETIC hackathon sample PDF and PNG files
inside public/samples/documents/ using Python standard library only.
Contains ZERO real citizen PII, Aadhaar, PAN, or bank details.
"""

from pathlib import Path
import struct
import zlib

OUT_DIR = Path(__file__).resolve().parents[2] / 'public' / 'samples' / 'documents'

# Minimal 5x7 uppercase/ASCII bitmap glyphs for readable synthetic PNG rendering
FONT_5X7: dict[str, tuple[str, ...]] = {
    ' ': ('00000', '00000', '00000', '00000', '00000', '00000', '00000'),
    '-': ('00000', '00000', '00000', '11111', '00000', '00000', '00000'),
    '.': ('00000', '00000', '00000', '00000', '00000', '01100', '01100'),
    ':': ('00000', '01100', '01100', '00000', '01100', '01100', '00000'),
    '/': ('00001', '00010', '00100', '00100', '01000', '10000', '00000'),
    '%': ('11001', '11010', '00100', '00100', '01011', '10011', '00000'),
    '(': ('00010', '00100', '01000', '01000', '01000', '00100', '00010'),
    ')': ('01000', '00100', '00010', '00010', '00010', '00100', '01000'),
    '0': ('01110', '10001', '10011', '10101', '11001', '10001', '01110'),
    '1': ('00100', '01100', '00100', '00100', '00100', '00100', '01110'),
    '2': ('01110', '10001', '00001', '00110', '01000', '10000', '11111'),
    '3': ('11110', '00001', '00001', '01110', '00001', '00001', '11110'),
    '4': ('00010', '00110', '01010', '10010', '11111', '00010', '00010'),
    '5': ('11111', '10000', '11110', '00001', '00001', '10001', '01110'),
    '6': ('00110', '01000', '10000', '11110', '10001', '10001', '01110'),
    '7': ('11111', '00001', '00010', '00100', '01000', '01000', '01000'),
    '8': ('01110', '10001', '10001', '01110', '10001', '10001', '01110'),
    '9': ('01110', '10001', '10001', '01111', '00001', '00010', '01100'),
    'A': ('01110', '10001', '10001', '11111', '10001', '10001', '10001'),
    'B': ('11110', '10001', '10001', '11110', '10001', '10001', '11110'),
    'C': ('01110', '10001', '10000', '10000', '10000', '10001', '01110'),
    'D': ('11100', '10010', '10001', '10001', '10001', '10010', '11100'),
    'E': ('11111', '10000', '10000', '11110', '10000', '10000', '11111'),
    'F': ('11111', '10000', '10000', '11110', '10000', '10000', '10000'),
    'G': ('01110', '10001', '10000', '10111', '10001', '10001', '01110'),
    'H': ('10001', '10001', '10001', '11111', '10001', '10001', '10001'),
    'I': ('01110', '00100', '00100', '00100', '00100', '00100', '01110'),
    'J': ('00111', '00010', '00010', '00010', '10010', '10010', '01100'),
    'K': ('10001', '10010', '10100', '11000', '10100', '10010', '10001'),
    'L': ('10000', '10000', '10000', '10000', '10000', '10000', '11111'),
    'M': ('10001', '11011', '10101', '10101', '10001', '10001', '10001'),
    'N': ('10001', '11001', '10101', '10011', '10001', '10001', '10001'),
    'O': ('01110', '10001', '10001', '10001', '10001', '10001', '01110'),
    'P': ('11110', '10001', '10001', '11110', '10000', '10000', '10000'),
    'Q': ('01110', '10001', '10001', '10001', '10101', '10010', '01101'),
    'R': ('11110', '10001', '10001', '11110', '10100', '10010', '10001'),
    'S': ('01111', '10000', '10000', '01110', '00001', '00001', '11110'),
    'T': ('11111', '00100', '00100', '00100', '00100', '00100', '00100'),
    'U': ('10001', '10001', '10001', '10001', '10001', '10001', '01110'),
    'V': ('10001', '10001', '10001', '10001', '10001', '01010', '00100'),
    'W': ('10001', '10001', '10001', '10101', '10101', '11011', '10001'),
    'X': ('10001', '10001', '01010', '00100', '01010', '10001', '10001'),
    'Y': ('10001', '10001', '01010', '00100', '00100', '00100', '00100'),
    'Z': ('11111', '00001', '00010', '00100', '01000', '10000', '11111'),
}


def build_pdf_bytes(lines: list[str]) -> bytes:
    """Constructs a minimal valid %PDF-1.4 document with Helvetica text lines."""
    stream_ops = ['BT', '/F1 12 Tf', '50 750 Td', '18 TL']
    for line in lines:
        escaped = line.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
        stream_ops.append(f'({escaped}) Tj T*')
    stream_ops.append('ET')
    stream_data = '\n'.join(stream_ops).encode('latin-1')

    objects = [
        b'1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
        b'2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
        b'3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
        f'4 0 obj << /Length {len(stream_data)} >>\nstream\n'.encode('ascii')
        + stream_data
        + b'\nendstream\nendobj\n',
        b'5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    ]

    pdf = bytearray(b'%PDF-1.4\n')
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_pos = len(pdf)
    pdf.extend(f'xref\n0 {len(objects) + 1}\n'.encode('ascii'))
    pdf.extend(b'0000000000 65535 f \n')
    for off in offsets[1:]:
        pdf.extend(f'{off:010d} 00000 n \n'.encode('ascii'))
    pdf.extend(
        f'trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n'.encode(
            'ascii'
        )
    )
    return bytes(pdf)


def _png_chunk(tag: bytes, payload: bytes) -> bytes:
    return struct.pack('>I', len(payload)) + tag + payload + struct.pack('>I', zlib.crc32(tag + payload) & 0xFFFFFFFF)


def build_text_png_bytes(
    lines: list[str],
    *,
    width: int = 860,
    height: int = 440,
    bg: int = 250,
    fg: int = 35,
    scale: int = 3,
) -> bytes:
    """Renders crisp grayscale text onto a valid PNG image using stdlib zlib."""
    pixels = [[bg] * width for _ in range(height)]
    # Draw subtle border
    for x in range(12, width - 12):
        pixels[12][x] = fg
        pixels[height - 13][x] = fg
    for y in range(12, height - 12):
        pixels[y][12] = fg
        pixels[y][width - 13] = fg

    cursor_y = 40
    for line in lines:
        cursor_x = 34
        for ch in line.upper():
            glyph = FONT_5X7.get(ch, FONT_5X7[' '])
            for gy, row in enumerate(glyph):
                for gx, bit in enumerate(row):
                    if bit == '1':
                        for sy in range(scale):
                            for sx in range(scale):
                                py = cursor_y + gy * scale + sy
                                px = cursor_x + gx * scale + sx
                                if 0 <= px < width and 0 <= py < height:
                                    pixels[py][px] = fg
            cursor_x += 6 * scale
            if cursor_x >= width - 36:
                break
        cursor_y += 12 * scale

    raw_scanlines = bytearray()
    for row in pixels:
        raw_scanlines.append(0)
        raw_scanlines.extend(row)

    ihdr = struct.pack('>IIBBBBB', width, height, 8, 0, 0, 0, 0)
    png = bytearray(b'\x89PNG\r\n\x1a\n')
    png.extend(_png_chunk(b'IHDR', ihdr))
    png.extend(_png_chunk(b'IDAT', zlib.compress(bytes(raw_scanlines), level=6)))
    png.extend(_png_chunk(b'IEND', b''))
    return bytes(png)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    (OUT_DIR / 'synthetic_income_certificate.pdf').write_bytes(
        build_pdf_bytes(
            [
                'SYNTHETIC HACKATHON SAMPLE DOCUMENT - NOT AN OFFICIAL RECORD',
                'Document Type: INCOME CERTIFICATE',
                'Issuing Authority: Tahsildar / MeeSeva Revenue Dept, Andhra Pradesh',
                'Academic / Financial Year: 2026-27',
                'Annual Family Income: Rs. 1,80,000',
                'Issue Date: 2026-07-14',
                'Valid Until: 2027-03-31',
                'Applicant Ref: Synthetic Demo Student (Zero Real PII)',
            ]
        )
    )

    (OUT_DIR / 'synthetic_bonafide_certificate.pdf').write_bytes(
        build_pdf_bytes(
            [
                'SYNTHETIC HACKATHON SAMPLE DOCUMENT - NOT AN OFFICIAL RECORD',
                'Document Type: BONAFIDE / STUDY CERTIFICATE',
                'Issuing Authority: Principal, Govt Engineering College (Convener Quota)',
                'Course Stage: B.Tech 1st Year Regular Program',
                'Academic Year: 2026-27',
                'Issue Date: 2026-08-18',
                'State: Andhra Pradesh',
            ]
        )
    )

    (OUT_DIR / 'synthetic_fee_receipt.pdf').write_bytes(
        build_pdf_bytes(
            [
                'SYNTHETIC HACKATHON SAMPLE DOCUMENT - NOT AN OFFICIAL RECORD',
                'Document Type: TUITION FEE RECEIPT',
                'Issuing Authority: College Accounts Office (AICTE Approved)',
                'Academic Year: 2026-27',
                'Issue Date: 2026-08-20',
                'Admission Mode: Convener Quota (Category-A)',
            ]
        )
    )

    (OUT_DIR / 'synthetic_class12_marksheet.png').write_bytes(
        build_text_png_bytes(
            [
                'SYNTHETIC HACKATHON SAMPLE - NO PII',
                'ACADEMIC MARKSHEET - CLASS 12 BOARD',
                'ISSUING AUTHORITY: BOARD OF INTERMEDIATE',
                'ACADEMIC YEAR: 2025-26',
                'ISSUE DATE: 2026-05-15',
                'BOARD STREAM PERCENTILE: 84.20%',
                'STATE: ANDHRA PRADESH',
            ]
        )
    )

    # Low-contrast blank/blurry unreadable test PNG
    (OUT_DIR / 'synthetic_unreadable_blur.png').write_bytes(
        build_text_png_bytes(
            [
                'SYNTHETIC BLURRY UNREADABLE SCAN SAMPLE',
                'FADED INK TEST',
            ],
            width=460,
            height=220,
            bg=238,
            fg=232,
            scale=2,
        )
    )

    print(f'Generated 5 synthetic sample files in {OUT_DIR}')


if __name__ == '__main__':
    main()
