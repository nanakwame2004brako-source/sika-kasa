# Instrument Sans has no cedi sign. This makes one from its own C and its own vertical bar, at each weight the app uses.
# Run from the app folder: python build/make_cedi.py
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools import subset

SRC = 'assets/fonts/InstrumentSans-VF.ttf'
for weight in (400, 600, 700):
    font = instancer.instantiateVariableFont(TTFont(SRC), {'wght': weight, 'wdth': 100})
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    c, bar = cmap[ord('C')], cmap[ord('|')]

    def bounds(name):
        pen = BoundsPen(glyphs)
        glyphs[name].draw(pen)
        return pen.bounds

    cx0, cy0, cx1, cy1 = bounds(c)
    bx0, _, bx1, _ = bounds(bar)
    half = (bx1 - bx0) / 2 * 1.05
    mid = cx0 + (cx1 - cx0) * .53
    over = 92
    pen = TTGlyphPen(glyphs)
    glyphs[c].draw(pen)
    x0, x1, y0, y1 = round(mid - half), round(mid + half), round(cy0 - over), round(cy1 + over)
    pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
    font['glyf'][c] = pen.glyph()
    for table in font['cmap'].tables:
        table.cmap = {0x20B5: c}
    opts = subset.Options(layout_features=[], name_IDs=[0, 1, 2, 13], notdef_outline=True)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=[0x20B5])
    sub.subset(font)
    for rec in font['name'].names:
        if rec.nameID == 1:
            rec.string = 'Sika Cedi'
    font.save(f'assets/fonts/SikaCedi-{weight}.ttf')
    print(weight, (x0, y0, x1, y1), font['hmtx'].metrics)
