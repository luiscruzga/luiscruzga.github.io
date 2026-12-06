#!/usr/bin/env python3
"""Genera el CV en Word (.docx) desde data/cv.json.

Uso:  python3 scripts/build_docx.py            -> cv/Luis_Cruz_CV_ES.docx y _EN.docx
Requiere: pip install python-docx
"""
import json
from pathlib import Path

from docx import Document
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "data" / "cv.json").read_text(encoding="utf-8"))
ACCENT = RGBColor(0x1D, 0x4E, 0xD8)
INK = RGBColor(0x0F, 0x17, 0x2A)
MUTED = RGBColor(0x47, 0x55, 0x69)
FONT = "Calibri"

LABELS = {
    "es": dict(profile="Perfil profesional", skills="Competencias técnicas y AI Engineering",
               exp="Experiencia profesional", edu="Formación, certificaciones e idiomas",
               oss="Open source y proyectos personales", certs="Certificaciones", langs="Idiomas",
               soft="Competencias clave", present="Presente", client="Cliente", current="ACTUAL",
               months="Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic".split()),
    "en": dict(profile="Professional profile", skills="Technical skills & AI Engineering",
               exp="Professional experience", edu="Education, certifications & languages",
               oss="Open source & side projects", certs="Certifications", langs="Languages",
               soft="Key skills", present="Present", client="Client", current="CURRENT",
               months="Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()),
}


def fmt(ym, L):
    if not ym:
        return L["present"]
    y, *m = ym.split("-")
    return f'{L["months"][int(m[0]) - 1]} {y}' if m else y


def run(p, text, bold=False, italic=False, color=INK, size=10):
    r = p.add_run(text)
    r.bold, r.italic = bold, italic
    r.font.size = Pt(size)
    r.font.color.rgb = color
    r.font.name = FONT
    return r


def spacing(p, before=0, after=2):
    pf = p.paragraph_format
    pf.space_before, pf.space_after = Pt(before), Pt(after)
    pf.line_spacing = 1.1


def bottom_border(p, color="1D4ED8", size=8):
    pPr = p._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    for k, v in (("w:val", "single"), ("w:sz", str(size)), ("w:space", "1"), ("w:color", color)):
        b.set(qn(k), v)
    bdr.append(b)
    pPr.append(bdr)


def heading(doc, text):
    p = doc.add_paragraph()
    spacing(p, before=10, after=4)
    run(p, text.upper(), bold=True, color=ACCENT, size=11.5)
    bottom_border(p, "CBD5E1", 4)
    p.paragraph_format.keep_with_next = True


def bullet(doc, parts):
    p = doc.add_paragraph(style="List Bullet")
    spacing(p, after=2)
    for text, kw in parts:
        run(p, text, **kw)
    return p


def build(lang):
    d, m, L = DATA[lang], DATA["meta"], LABELS[lang]
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin = sec.right_margin = Cm(1.7)
    sec.top_margin = sec.bottom_margin = Cm(1.5)
    st = doc.styles["Normal"]
    st.font.name, st.font.size = FONT, Pt(10)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

    p = doc.add_paragraph(); spacing(p, after=2)
    run(p, m["name"].upper(), bold=True, size=22)
    p = doc.add_paragraph(); spacing(p, after=3)
    run(p, d["headline"], bold=True, size=10)
    p = doc.add_paragraph(); spacing(p, after=6)
    contact = [m["location"], m["phone"], m["email"], f'LinkedIn: {m["linkedinLabel"]}',
               f'GitHub: {m["githubUser"]}', m["website"].replace("https://", "")]
    run(p, "  |  ".join(contact), color=MUTED, size=9)
    bottom_border(p)

    heading(doc, L["profile"])
    for para in d["summary"]:
        p = doc.add_paragraph(); spacing(p, after=4)
        run(p, para)

    heading(doc, L["skills"])
    for s in d["skills"]:
        bullet(doc, [(s["group"] + ": ", dict(bold=True)), (", ".join(s["items"]) + ".", {})])

    heading(doc, L["exp"])
    for j in d["experience"]:
        p = doc.add_paragraph(); spacing(p, before=6, after=0)
        p.paragraph_format.keep_with_next = True
        p.paragraph_format.tab_stops.add_tab_stop(Cm(17.6), WD_TAB_ALIGNMENT.RIGHT)
        run(p, j["role"], bold=True, size=10.5)
        if j.get("current"):
            run(p, f'  {L["current"]}', bold=True, color=ACCENT, size=8)
        run(p, f'\t{fmt(j["start"], L)} – {fmt(j["end"], L)}', color=MUTED, size=9)
        p = doc.add_paragraph(); spacing(p, after=2)
        p.paragraph_format.keep_with_next = True
        run(p, j["company"], bold=True, size=9.5)
        run(p, f' | {L["client"]}: {j["client"]} | {j["location"]}', italic=True, color=MUTED, size=9.5)
        for b in j["bullets"]:
            bullet(doc, [(b, {})])
        if j["stack"]:
            bullet(doc, [("Stack: ", dict(bold=True, size=9)),
                         (", ".join(j["stack"]) + ".", dict(italic=True, color=MUTED, size=9))])

    heading(doc, L["edu"])
    for e in d["education"]:
        bullet(doc, [(e["degree"], dict(bold=True)),
                     (f' – {e["school"]}, {e["location"]} | {e["start"]} – {e["end"]}', dict(italic=True))])
    bullet(doc, [(L["certs"] + ": ", dict(bold=True)), (" | ".join(d["certifications"]), {})])
    bullet(doc, [(L["langs"] + ": ", dict(bold=True)),
                 (" | ".join(f'{x["name"]} ({x["level"]})' for x in d["languages"]), {})])
    bullet(doc, [(L["soft"] + ": ", dict(bold=True)), (d["softSkills"], {})])

    heading(doc, L["oss"])
    for pr in d["projects"]:
        bullet(doc, [(pr["name"], dict(bold=True)), (" – " + pr["desc"], {})])

    out = ROOT / "cv" / f"Luis_Cruz_CV_{lang.upper()}.docx"
    doc.save(out)
    print("✔", out.relative_to(ROOT))


if __name__ == "__main__":
    for lg in ("es", "en"):
        build(lg)
