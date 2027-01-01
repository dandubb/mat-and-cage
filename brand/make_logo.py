"""Draws every Mat & Cage logo file. Needs fonttools and the Sofia Sans Extra Condensed Black font (SIL Open Font License)."""
import sys, os, re
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
FONT = TTFont(sys.argv[1]); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'logo'); os.makedirs(OUT, exist_ok=True)
GS, CM, CAP = FONT.getGlyphSet(), FONT.getBestCmap(), FONT['OS/2'].sCapHeight
Y, K, R, W = '#ffcf1a', '#111111', '#d3202b', '#ffffff'

def word(text, x, base, h, track=0):
    """Outlined text: returns (path, right edge). x is the left edge of the ink."""
    s = h / CAP; d = ''; first = True
    for ch in text:
        g = CM[ord(ch)]; b = BoundsPen(GS); GS[g].draw(b)
        if first: x -= b.bounds[0] * s; first = False
        p = SVGPathPen(GS, lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); GS[g].draw(TransformPen(p, (s, 0, 0, -s, x, base))); d += p.getCommands()
        right = x + b.bounds[2] * s; x += GS[g].width * s + track
    return d, right

# The ampersand is one belt in two strands, drawn in a 220 x 250 box. The second strand passes over the first.
UNDER = 'M196 232L74 96C46 64 58 24 98 24C138 24 148 66 116 92'
OVER = 'M116 92L66 130C18 166 34 226 88 226C138 226 172 190 186 134'
def belt(x, y, s, body=R, line=W, gap=None, w=37):
    def strand(d, cap=''):
        o = f'<path d="{d}" stroke="{gap}" stroke-width="{w+13}"/>' if gap else ''
        o += f'<path d="{d}" stroke="{body}" stroke-width="{w}"/>'
        if line:
            o += f'<path d="{d}" stroke="{line}" stroke-width="{w-12}"/><path d="{d}" stroke="{body}" stroke-width="{w-17}"/>'
        return o
    return f'<g transform="translate({x} {y}) scale({s})" fill="none" stroke-linejoin="round">{strand(UNDER)}{strand(OVER)}' + \
        (f'<path d="M116 92L112 95" stroke="{body}" stroke-width="{w}"/>' if not line else f'<path d="M120 89L112 95" stroke="{body}" stroke-width="{w}"/><path d="M122 87L110 97" stroke="{line}" stroke-width="{w-12}"/><path d="M124 85L108 98" stroke="{body}" stroke-width="{w-17}"/>') + '</g>'

def link(id, c, step=34, sw=4):
    return f'<pattern id="{id}" width="{step}" height="{step}" patternUnits="userSpaceOnUse"><path d="M0 0L{step} {step}M{step} 0L0 {step}" stroke="{c}" stroke-width="{sw}"/></pattern>'

def svg(name, w, h, body, title='Mat &amp; Cage'):
    open(f'{OUT}/{name}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" width="{w:g}" height="{h:g}" role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n')

def lockup(name, mono=None):
    H, cap, base, pad, gap = 280, 176, 228, 44, 96
    mat, r1 = word('MAT', pad, base, cap, 3)
    seam = r1 + gap; cage, r2 = word('CAGE', seam + gap + 20, base, cap, 3); WD = round(r2 + pad)
    ax = seam - 112
    if mono:
        ink, paper = mono
        b = f'<mask id="m"><rect width="{WD}" height="{H}" fill="#fff"/><path d="{mat}" fill="#000"/><path d="{cage}" fill="#fff"/>{belt(ax, 15, 1, "#000", None, "#000", 50)}</mask>'
        b = f'<rect x="5" y="5" width="{WD-10}" height="{H-10}" fill="none" stroke="{ink}" stroke-width="10"/><path d="{mat}" fill="{ink}"/><path d="M{seam} 0H{WD}V{H}H{seam}Z" fill="{ink}"/><path d="{cage}" fill="{paper}"/>{belt(ax, 15, 1, ink, paper, paper)}'
    else:
        tat = f'<path d="M0 {H/2}H{seam}M{seam/2:.0f} 0V{H/2}M{seam/3:.0f} {H/2}V{H}" stroke="{K}" stroke-opacity=".13" stroke-width="4"/>'
        b = f'<defs>{link("c", "#ffcf1a")}</defs><path d="M0 0H{seam}V{H}H0Z" fill="{Y}"/>{tat}<path d="M{seam} 0H{WD}V{H}H{seam}Z" fill="{K}"/><path d="M{seam} 0H{WD}V{H}H{seam}Z" fill="url(#c)" opacity=".24"/><path d="{mat}" fill="{K}"/><path d="{cage}" fill="{W}"/>{belt(ax, 15, 1, R, W, W)}'
    svg(name, WD, H, b); return WD, H

def icon(name, S=512, small=False):
    s = 1.72 if not small else 1.86
    x, y = S/2 - 113*s, S/2 - 125*s
    fence = '' if small else f'<path d="M{S/2} 0H{S}V{S}H{S/2}Z" fill="url(#c)" opacity=".38"/>'
    seams = '' if small else f'<path d="M0 {S/2}H{S/2}M{S/4} 0V{S/2}" stroke="{K}" stroke-opacity=".15" stroke-width="6"/>'
    svg(name, S, S, f'<defs>{link("c", Y, 52, 7)}</defs><path d="M0 0H{S/2}V{S}H0Z" fill="{Y}"/>{seams}<path d="M{S/2} 0H{S}V{S}H{S/2}Z" fill="{K}"/>{fence}{belt(x, y, s, R, None if small else W, W, 44 if small else 37)}')

def banner(name, W_=1200, H_=630):
    inner = open(f'{OUT}/mat-and-cage-logo.svg').read().split('</title>')[1].replace('</svg>', '')
    inner = re.sub(r'<path [^>]*url\(#c\)[^>]*/>|<path d="M[\d.]+ 0H[\d.]+V280[^>]*fill="#111111"/>', '', inner)
    lw = lockup('mat-and-cage-logo')[0]; s = W_ / lw; top = (H_ - 280 * s) / 2; seam = float(inner.split('M0 0H')[1].split('V')[0]) * s
    svg(name, W_, H_, f'<defs>{link("d", Y)}</defs><path d="M0 0H{seam:.1f}V{H_}H0Z" fill="{Y}"/><path d="M{seam:.1f} 0H{W_}V{H_}H{seam:.1f}Z" fill="{K}"/><path d="M{seam:.1f} 0H{W_}V{H_}H{seam:.1f}Z" fill="url(#d)" opacity=".24"/><g transform="translate(0 {top:.1f}) scale({s:.4f})">{inner}</g>')

print(lockup('mat-and-cage-logo'))
lockup('mat-and-cage-black', (K, W)); lockup('mat-and-cage-white', (W, K))
icon('mat-and-cage-icon'); icon('mat-and-cage-favicon', small=True)
banner('mat-and-cage-banner')

def emblem(name='mat-and-cage-emblem', S=440):
    """Round M&C mark used in the site's illustrations, the profile picture and the home-screen icon. Returns the drawing, centred on 0,0."""
    cap, base, r = 158, 79, 188
    m, mr = word('M', 0, base, cap); c, cr = word('C', 0, base, cap)
    bs, bw = .78, 220 * .78                       # belt ampersand
    lap = 20                                      # how far the belt covers each letter
    total = mr + cr + bw - 2 * lap - 14; x = -total / 2
    m, mr = word('M', x, base, cap); bx = mr - lap - 4; c, cr = word('C', bx + bw - lap - 10, base, cap)
    seam = (bx + 113 * bs) * .93
    d = f'<circle r="214" fill="{K}"/><circle r="203" fill="{W}"/><circle r="{r}" fill="{Y}"/>' \
        f'<path d="M{seam:.1f} {-(r*r-seam*seam)**.5:.1f}A{r} {r} 0 0 1 {seam:.1f} {(r*r-seam*seam)**.5:.1f}Z" fill="{K}"/>' \
        f'<g transform="scale(.93)"><path d="{m}" fill="{K}"/><path d="{c}" fill="{W}"/>{belt(round(bx,1), round(-125*bs,1), bs, R, W, W)}</g>'
    svg(name, S, S, f'<g transform="translate({S/2:g} {S/2:g})">{d}</g>', 'M&amp;C'); return d
emblem()
