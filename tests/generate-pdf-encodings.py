"""Reproduz mapeamentos factuais de codificação PDF a partir da fonte primária.
Uso opcional: python tests/generate-pdf-encodings.py /caminho/PDF32000_2008.pdf
Requer pdftotext e fontTools (AGL). Nenhuma dependência nova no navegador/CI.
Fonte: https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf
Annex D.2, pp. 653–656 (PDF páginas 661–664), notas 1–6; §9.6.6, tabela 114.
AGL 2.0: https://github.com/adobe-type-tools/agl-aglfn/blob/4036a9ca80a62f64f9de4f7321a9a045ad0ecfd6/glyphlist.txt
"""
from pathlib import Path
import sys
import subprocess
import re
import json
from fontTools import agl

pdf = Path(sys.argv[1])
text = subprocess.check_output(
    ['pdftotext', '-f', '661', '-l', '664', '-layout', str(pdf), '-'], text=True
).split('1. In PDF 1.3')[0]
pattern = re.compile(r'(?<!\S)([A-Za-z][A-Za-z0-9]*)\s+(?:[1-6]\s+)?([0-7]{3}|—)\s+([0-7]{3}|—)\s+([0-7]{3}|—)\s+([0-7]{3}|—)(?=\s|$)')
rows = pattern.findall(text)
assert len(rows) == len({row[0] for row in rows}) == 229
glyphs = {}
for name, *_ in rows:
    u = agl.toUnicode(name)
    assert len(u) == 1
    glyphs[name] = ord(u)
for name in ('nbspace', 'nonbreakingspace'):
    glyphs[name] = ord(agl.toUnicode(name))
encodings = {}
for col, name, expected in ((1, 'StandardEncoding', 149), (2, 'MacRomanEncoding', 207), (3, 'WinAnsiEncoding', 216)):
    table = [None] * 256
    for row in rows:
        if row[col] != '—':
            code = int(row[col], 8)
            assert table[code] is None
            table[code] = glyphs[row[0]]
    assert sum(x is not None for x in table) == expected
    encodings[name] = table
# Notas D.2 (p. 656): espaços não separáveis e hífen discricionário têm
# significado próprio; códigos WinAnsi não atribuídos acima de 040 são bullet.
encodings['MacRomanEncoding'][0o312] = 0x00A0
win = encodings['WinAnsiEncoding']
win[0o240] = 0x00A0
win[0o255] = 0x00AD
for idx in range(33, 256):
    if win[idx] is None:
        win[idx] = 0x2022
assert encodings['MacRomanEncoding'][0o333] == 0x00A4
assert encodings['MacRomanEncoding'][0o236] == 0x00FB
assert encodings['StandardEncoding'][0o256] == 0xFB01
assert encodings['StandardEncoding'][0o257] == 0xFB02
assert sum(v is not None for v in win) == 224
lines = ['  // BEGIN PDF SIMPLE ENCODINGS (generated from PDF 32000-1 Annex D.2 + AGL)',
         '  // AGL subset licensed BSD-3-Clause; see licenses/adobe-glyph-list.txt.',
         '  var PDF_SIMPLE={']
for name, table in encodings.items():
    lines.append('    '+name+':[')
    for i in range(0, 256, 16):
        lines.append('      '+','.join('null' if x is None else '0x%04X'%x for x in table[i:i+16])+',')
    lines.append('    ],')
lines.append('  };')
lines.append('  var AGL_LATIN={')
items = sorted(glyphs.items())
for i in range(0,len(items),8):
    lines.append('    '+','.join(json.dumps(k)+':0x%04X'%v for k,v in items[i:i+8])+',')
lines.extend(['  };', '  // END PDF SIMPLE ENCODINGS'])
generated = '\n'.join(lines)+'\n'
index = Path(__file__).resolve().parent.parent/'index.html'
html = index.read_text()
begin = html.index('  // BEGIN PDF SIMPLE ENCODINGS') if '  // BEGIN PDF SIMPLE ENCODINGS' in html else html.index('  var WIN_HIGH =')
end = (html.index('  // END PDF SIMPLE ENCODINGS',begin)+len('  // END PDF SIMPLE ENCODINGS\n')) if '  // END PDF SIMPLE ENCODINGS' in html else html.index('  function parseCMap(text)',begin)
index.write_text(html[:begin]+generated+'\n'+html[end:].lstrip('\n'))
license_path=index.parent/'licenses'/'adobe-glyph-list.txt'
license_path.parent.mkdir(exist_ok=True)
license_path.write_text('Adobe Glyph List 2.0 — subset used by PDF-IA\n'
                        'Source: https://github.com/adobe-type-tools/agl-aglfn/blob/4036a9ca80a62f64f9de4f7321a9a045ad0ecfd6/glyphlist.txt\n\n'
                        + '\n'.join(line[2:] if line.startswith('# ') else line[1:] if line.startswith('#') else line
                                    for line in agl._aglText.split('# Name:')[0].splitlines())+'\n')
print('Annex D.2:',len(rows),'nomes; mapas',[(k,sum(v is not None for v in t)) for k,t in encodings.items()])
