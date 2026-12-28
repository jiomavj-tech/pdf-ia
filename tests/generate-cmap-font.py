"""Gera fontes inteiramente sintéticas para teste, sem fontes de terceiros.
Reprodução opcional com fontTools; CI usa as fixtures fixadas em JSON.
"""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from io import BytesIO
from pathlib import Path
import base64
import json

def fixture(ambiguous=False):
    fb = FontBuilder(1000, isTTF=True)
    order = ['.notdef', 'A', 'B']
    fb.setupGlyphOrder(order)
    charmap = {65: 'A', 66: 'B'}
    if ambiguous:
        charmap[0x391] = 'A'
    fb.setupCharacterMap(charmap)
    glyphs = {}
    for name in order:
        pen = TTGlyphPen(None)
        if name != '.notdef':
            pen.moveTo((40, 0))
            pen.lineTo((460, 0))
            pen.lineTo((460, 600 if name == 'A' else 450))
            pen.lineTo((40, 600 if name == 'A' else 450))
            pen.closePath()
        glyphs[name] = pen.glyph()
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (500, 0) for n in order})
    fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({'familyName':'Fixture PDF IA','styleName':'Regular',
                       'uniqueFontIdentifier':'Fixture PDF IA Synthetic',
                       'fullName':'Fixture PDF IA Regular','psName':'FixturePDFIA-Regular'})
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
    fb.setupPost()
    fb.setupMaxp()
    fb.font['head'].created = fb.font['head'].modified = 2082844800
    out = BytesIO()
    fb.save(out)
    return base64.b64encode(out.getvalue()).decode()

Path(__file__).with_name('cmap-font.json').write_text(json.dumps({
    'descricao': 'Fonte vetorial sintética original, apenas retângulos e mapas A/B; não é fonte de terceiros.',
    'normal': fixture(),
    'ambigua': fixture(True)
}, indent=2) + '\n')
