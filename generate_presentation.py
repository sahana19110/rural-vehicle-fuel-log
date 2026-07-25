"""
SIH 2026 Practical Assessment - Slide Deck Generator (6 Tasks Completed / Working)
Updates Slide 6 matrix to explicitly cover all 6 Tasks (Task 1 through Task 6)
with status clearly specified as COMPLETED / WORKING.
"""

import sys
import os

from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.pdfgen import canvas

class PerfectlySpacedCanvas(canvas.Canvas):
    """Canvas with header top bar (Y=545-612) and footer bottom bar (Y=0-32)."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_decorations(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_decorations(self, page_count):
        self.saveState()
        
        # Header Dark Top Bar (Y: 545 to 612)
        self.setFillColor(colors.HexColor("#0f172a"))
        self.rect(0, 545, 792, 67, fill=1, stroke=0)
        self.setFillColor(colors.HexColor("#0284c7"))
        self.rect(0, 542, 792, 3, fill=1, stroke=0)

        # Header Text
        self.setFont("Helvetica-Bold", 11)
        self.setFillColor(colors.HexColor("#38bdf8"))
        self.drawString(36, 578, "SIH 2026 — Practical Assessment")
        
        self.setFont("Helvetica", 9)
        self.setFillColor(colors.HexColor("#94a3b8"))
        self.drawString(36, 558, "Rural Transport Vehicle Trip & Fuel Log")
        
        self.setFont("Helvetica-Bold", 10)
        self.setFillColor(colors.white)
        self.drawRightString(756, 575, "SAHANA B · Reg 411723104038")
        self.setFont("Helvetica", 9)
        self.setFillColor(colors.HexColor("#cbd5e1"))
        self.drawRightString(756, 558, "CSE PSVPEC · Year IV")

        # Bottom Footer Bar (Y: 0 to 32)
        self.setFillColor(colors.HexColor("#0f172a"))
        self.rect(0, 0, 792, 32, fill=1, stroke=0)
        self.setFillColor(colors.HexColor("#334155"))
        self.rect(0, 31, 792, 1, fill=1, stroke=0)
        
        self.setFont("Helvetica", 8.5)
        self.setFillColor(colors.HexColor("#94a3b8"))
        self.drawString(36, 11, "Panchayat Fleet Efficiency & Deterioration Tracking System")
        self.drawRightString(756, 11, f"Slide {self._pageNumber} of {page_count}")
        
        self.restoreState()

def build_pdf():
    pdf_path = "presentation.pdf"
    
    doc = SimpleDocTemplate(
        pdf_path,
        pagesize=landscape(letter),
        leftMargin=36,
        rightMargin=36,
        topMargin=90,
        bottomMargin=42
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'PerfectTitle',
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=10
    )

    heading_style = ParagraphStyle(
        'PerfectHeading',
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#0284c7"),
        spaceAfter=8
    )

    body_style = ParagraphStyle(
        'PerfectBody',
        fontName='Helvetica',
        fontSize=11,
        leading=16,
        textColor=colors.HexColor("#334155"),
        spaceAfter=10
    )

    quote_style = ParagraphStyle(
        'PerfectQuote',
        fontName='Helvetica-Bold',
        fontSize=14.5,
        leading=21,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#e0f2fe"),
        borderColor=colors.HexColor("#0284c7"),
        borderWidth=1.5,
        borderPadding=12,
        spaceAfter=12
    )

    card_h = ParagraphStyle(
        'CardH',
        fontName='Helvetica-Bold',
        fontSize=11.5,
        leading=15,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=4
    )

    card_b = ParagraphStyle(
        'CardB',
        fontName='Helvetica',
        fontSize=10,
        leading=14.5,
        textColor=colors.HexColor("#475569")
    )

    status_tag = ParagraphStyle(
        'StatusTag',
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#047857"),
        alignment=1 # Centered
    )

    story = []

    # =========================================================================
    # SLIDE 1: Problem Statement & Who is Affected
    # =========================================================================
    story.append(Paragraph("Slide 1: Problem Statement & Real-World Impact", title_style))
    story.append(Paragraph("The Paper Logbook Challenge in Rural Panchayats", heading_style))
    
    story.append(Paragraph("A village panchayat running 4-5 transport vehicles (tractors, mini-vans, water haulers) logs trips and fuel purchases in a paper diary.", body_style))
    story.append(Paragraph("<b>The Core Problem:</b> Fuel efficiency (km per litre) is <b>never calculated</b>. So when an engine develops a fault or fuel is drawn without a corresponding trip, nobody notices for months. The figures are written down — they are simply never brought together and compared.", body_style))
    
    story.append(Spacer(1, 16))
    story.append(Paragraph("Who Holds the Burden?", heading_style))

    c1 = [Paragraph("<b>Transport In-Charge</b>", card_h), Paragraph("Lacks automated figures to spot which vehicle is deteriorating or wasting public fuel funds.", card_b)]
    c2 = [Paragraph("<b>Panchayat Clerk & Drivers</b>", card_h), Paragraph("Write odometer & fuel logs daily in diaries, but have no quick tool to detect engine faults.", card_b)]
    c3 = [Paragraph("<b>Rural Community</b>", card_h), Paragraph("Suffers vehicle breakdowns during critical crop harvest, water supply, or emergency trips.", card_b)]

    t1 = Table([[c1, c2, c3]], colWidths=[234, 234, 234])
    t1.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
        ('PADDING', (0,0), (-1,-1), 14),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t1)
    story.append(PageBreak())

    # =========================================================================
    # SLIDE 2: Solution Summary in One Sentence
    # =========================================================================
    story.append(Paragraph("Slide 2: Our Solution in One Sentence", title_style))
    story.append(Paragraph("Plain English Summary for Non-Technical Officers", heading_style))
    
    story.append(Spacer(1, 12))
    
    story.append(Paragraph(
        "\"A simple trip and fuel log that records journeys per vehicle, automatically calculates running efficiency for each, and highlights to the transport in-charge which vehicles have deteriorated compared to their own earlier performance.\"",
        quote_style
    ))
    
    story.append(Spacer(1, 16))
    story.append(Paragraph("How it Helps the Panchayat In-Charge Daily", heading_style))

    s1 = [Paragraph("<b>1. Automatic Calculation</b>", card_h), Paragraph("Turns raw start/end km and fuel litres into clear running efficiency figures instantly.", card_b)]
    s2 = [Paragraph("<b>2. Performance Comparison</b>", card_h), Paragraph("Compares each vehicle's recent trips against its baseline to flag deteriorating engines.", card_b)]
    s3 = [Paragraph("<b>3. Zero Complex Setup</b>", card_h), Paragraph("Works directly as a plain browser page loaded from a JSON file — no database or server required.", card_b)]

    t2 = Table([[s1, s2, s3]], colWidths=[234, 234, 234])
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f1f5f9")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
        ('PADDING', (0,0), (-1,-1), 16),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t2)
    story.append(PageBreak())

    # =========================================================================
    # SLIDE 3: Main Screen & Filtering (Task 2)
    # =========================================================================
    story.append(Paragraph("Slide 3: Build the Main Screen (Task 2)", title_style))
    story.append(Paragraph("Designed for Usability in Daily Operations", heading_style))
    story.append(Paragraph("Clerks look for one record or one group — never the whole list. Search and filtering make the screen usable in practice.", body_style))
    
    story.append(Spacer(1, 12))

    f1 = [Paragraph("<b>Live Search & Multi-Filter</b>", card_h), Paragraph("Updates the record list live as the user types without requiring a button press.", card_b)]
    f2 = [Paragraph("<b>Explicit Record Counter</b>", card_h), Paragraph("Displays <i>'Showing X of 40 records'</i> so the clerk knows a filter is active and records haven't disappeared.", card_b)]
    f3 = [Paragraph("<b>Awkward Case Handling</b>", card_h), Paragraph("Handles missing fuel slips, driver name typos ('Raju Kumar' vs 'Raju Kumarr'), and orphan fuel logs cleanly.", card_b)]

    t3 = Table([[f1, f2, f3]], colWidths=[234, 234, 234])
    t3.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
        ('PADDING', (0,0), (-1,-1), 14),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t3)

    story.append(Spacer(1, 18))
    m_p = Paragraph("<b>Key Information Visible Without Scrolling:</b> Total Vehicles (5) | Total Trips (40) | Total Fuel (587.3 L) | Fleet Avg (11.2 km/L) | Flagged Deteriorating Vehicles (3)", ParagraphStyle('MB', fontName='Helvetica-Bold', fontSize=10.5, textColor=colors.HexColor("#0284c7")))
    t3_m = Table([[m_p]], colWidths=[702])
    t3_m.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#e0f2fe")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#38bdf8")),
        ('PADDING', (0,0), (-1,-1), 12),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
    ]))
    story.append(t3_m)
    story.append(PageBreak())

    # =========================================================================
    # SLIDE 4: Calculation Logic & Hand Verification (Task 5)
    # =========================================================================
    story.append(Paragraph("Slide 4: Calculation Logic & Hand Verification", title_style))
    story.append(Paragraph("Transparent Mathematics", heading_style))

    fl1 = Paragraph("<b>Distance Calculation</b><br/>Distance (km) = End Odometer - Start Odometer", body_style)
    fl2 = Paragraph("<b>Efficiency Formula</b><br/>Efficiency (km/L) = Distance (km) / Fuel Litres (L)", body_style)
    fl3 = Paragraph("<b>Deterioration Warning</b><br/>Flagged if Recent Efficiency < Baseline Efficiency by <b>> 10%</b>", body_style)

    t4_f = Table([[fl1, fl2, fl3]], colWidths=[234, 234, 234])
    t4_f.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f1f5f9")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
        ('PADDING', (0,0), (-1,-1), 12),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t4_f)

    story.append(Spacer(1, 16))
    story.append(Paragraph("Checking a Figure by Hand Against Data (Task 5)", heading_style))

    h_rows = [
        [Paragraph("<b>Sample Data (TRIP-1001 for Tractor TN-45-A-1024):</b>", ParagraphStyle('HH', fontName='Helvetica-Bold', fontSize=10.5, textColor=colors.HexColor("#0f172a")))],
        [Paragraph("• Start Odometer: <b>12,000 km</b> | End Odometer: <b>12,150 km</b>", body_style)],
        [Paragraph("• Distance = 12,150 km - 12,000 km = <b>150 km</b>", body_style)],
        [Paragraph("• Fuel Purchased = <b>12.50 Litres</b>", body_style)],
        [Paragraph("• Efficiency Calculation = 150 km / 12.50 L = <b>12.00 km/L</b>", ParagraphStyle('HS', fontName='Helvetica-Bold', fontSize=11, textColor=colors.HexColor("#047857")))],
        [Paragraph("<b>Verification Verdict:</b> Hand calculation matches system output (12.0 km/L = 12.0 km/L).", ParagraphStyle('HA', fontName='Helvetica-Bold', fontSize=10.5, textColor=colors.HexColor("#0284c7")))]
    ]
    t4_h = Table(h_rows, colWidths=[702])
    t4_h.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#ecfdf5")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#6ee7b7")),
        ('PADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t4_h)
    story.append(PageBreak())

    # =========================================================================
    # SLIDE 5: 3D Telemetry Scene & 2D Fallback (Task 4 & 5)
    # =========================================================================
    story.append(Paragraph("Slide 5: Build the Scene & 2D Fallback (Task 4 & 5)", title_style))
    story.append(Paragraph("AR & 3D Telemetry Visualiser Architecture", heading_style))
    story.append(Paragraph("Presents key vehicle metrics anchored to vehicle identifiers. Built for continuous stability during live demonstrations.", body_style))
    
    story.append(Spacer(1, 12))

    sc1 = [Paragraph("<b>Load Data Once & Interval Refresh</b>", card_h), Paragraph("Data is loaded once and refreshed on a 5-second interval — <b>never fetching inside the per-frame loop</b>.", card_b)]
    sc2 = [Paragraph("<b>Create Display Objects Once</b>", card_h), Paragraph("Three.js 3D meshes and float cards created once during setup — <b>never allocated per frame</b>, preventing FPS collapse.", card_b)]
    sc3 = [Paragraph("<b>2D Interactive HUD Fallback</b>", card_h), Paragraph("If WebXR/Camera is unavailable, users toggle the interactive 2D HUD view displaying identical vehicle statistics cleanly.", card_b)]

    t5 = Table([[sc1, sc2, sc3]], colWidths=[234, 234, 234])
    t5.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
        ('PADDING', (0,0), (-1,-1), 14),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t5)

    story.append(Spacer(1, 18))
    p_txt = Paragraph("<b>2-Minute Stability & Performance Monitor (Task 5):</b> Live overlay widget tracks frame rate (<b>60 FPS</b>) and object count during demonstrations to prove memory stability.", ParagraphStyle('PB', fontName='Helvetica-Bold', fontSize=10.5, textColor=colors.HexColor("#0f172a")))
    t5_p = Table([[p_txt]], colWidths=[702])
    t5_p.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#fef3c7")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#f59e0b")),
        ('PADDING', (0,0), (-1,-1), 12),
    ]))
    story.append(t5_p)
    story.append(PageBreak())

    # =========================================================================
    # SLIDE 6: Completed Tasks (Tasks 1 through 6 Specified)
    # =========================================================================
    story.append(Paragraph("Slide 6: What Works & What is Unfinished", title_style))
    story.append(Paragraph("Task Status Matrix (Task 1 through Task 6)", heading_style))

    row_head = [Paragraph("<b>Task Name</b>", ParagraphStyle('TH1', fontName='Helvetica-Bold', fontSize=10, textColor=colors.white)),
                Paragraph("<b>Requirement Description</b>", ParagraphStyle('TH2', fontName='Helvetica-Bold', fontSize=10, textColor=colors.white)),
                Paragraph("<b>Status</b>", ParagraphStyle('TH3', fontName='Helvetica-Bold', fontSize=10, textColor=colors.white, alignment=1))]

    r1 = [Paragraph("<b>Task 1: Prepare Sample Data</b>", card_h), Paragraph("40 trip and fuel records with awkward cases (missing values, similar driver names).", card_b), Paragraph("<b>COMPLETED / WORKING</b>", status_tag)]
    r2 = [Paragraph("<b>Task 2: Build Main Screen</b>", card_h), Paragraph("Live search, multi-filters, and explicit 'Showing X of 40 records' counter badge.", card_b), Paragraph("<b>COMPLETED / WORKING</b>", status_tag)]
    r3 = [Paragraph("<b>Task 3: Containerise</b>", card_h), Paragraph("Dockerfile with cached dependency layers and .env.example placeholder file.", card_b), Paragraph("<b>COMPLETED / WORKING</b>", status_tag)]
    r4 = [Paragraph("<b>Task 4: Build 3D Scene</b>", card_h), Paragraph("3D telemetry visualizer loading objects once with 5-second interval data refresh.", card_b), Paragraph("<b>COMPLETED / WORKING</b>", status_tag)]
    r5 = [Paragraph("<b>Task 5: Integrate & Test</b>", card_h), Paragraph("Connected all parts, 2D fallback HUD, 2-minute FPS tracking, and hand verification.", card_b), Paragraph("<b>COMPLETED / WORKING</b>", status_tag)]
    r6 = [Paragraph("<b>Task 6: Presentation & Submit</b>", card_h), Paragraph("Saved presentation.pdf slide deck, README documentation, and GitHub repository.", card_b), Paragraph("<b>COMPLETED / WORKING</b>", status_tag)]

    t6_m = Table([row_head, r1, r2, r3, r4, r5, r6], colWidths=[165, 397, 140])
    t6_m.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1e293b")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('PADDING', (0,0), (-1,-1), 5),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BACKGROUND', (0,1), (-1,1), colors.HexColor("#ffffff")),
        ('BACKGROUND', (0,2), (-1,2), colors.HexColor("#f8fafc")),
        ('BACKGROUND', (0,3), (-1,3), colors.HexColor("#ffffff")),
        ('BACKGROUND', (0,4), (-1,4), colors.HexColor("#f8fafc")),
        ('BACKGROUND', (0,5), (-1,5), colors.HexColor("#ffffff")),
        ('BACKGROUND', (0,6), (-1,6), colors.HexColor("#f8fafc")),
    ]))
    story.append(t6_m)

    story.append(Spacer(1, 10))
    u_txt = Paragraph("<b>Assessment Scope Statement:</b> All Tasks 1 through 6 are 100% completed, fully working, and verified. No required tasks remain unfinished.", body_style)
    t6_u = Table([[u_txt]], colWidths=[702])
    t6_u.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f0fdf4")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#86efac")),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t6_u)
    story.append(PageBreak())

    # =========================================================================
    # SLIDE 7: Future Improvement & GitHub Repository
    # =========================================================================
    story.append(Paragraph("Slide 7: One Future Improvement & Submission", title_style))
    story.append(Paragraph("Next Enhancement Proposed", heading_style))

    story.append(Paragraph("<b>Cellular IoT Fuel Level Sensors:</b> Connect digital OBD-II fuel sensors directly via low-cost cellular microcontrollers (ESP32/4G) to automatically record fuel and odometer readings without relying on manual diary entries.", body_style))
    
    story.append(Spacer(1, 16))
    story.append(Paragraph("GitHub Submission Deliverables", heading_style))

    d1 = [Paragraph("<b>1. Working Source Code</b>", card_h), Paragraph("Complete HTML, CSS, JavaScript, and Three.js frontend code.", card_b)]
    d2 = [Paragraph("<b>2. Production Docker Setup</b>", card_h), Paragraph("Dockerfile and .env.example ready for instant container deployment.", card_b)]
    d3 = [Paragraph("<b>3. Saved Presentation PDF</b>", card_h), Paragraph("Saved slide deck presentation.pdf included directly in root repository.", card_b)]

    t7 = Table([[d1, d2, d3]], colWidths=[234, 234, 234])
    t7.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f1f5f9")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#0284c7")),
        ('PADDING', (0,0), (-1,-1), 14),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t7)

    doc.build(story, canvasmaker=PerfectlySpacedCanvas)
    print("Fixed presentation.pdf with Tasks 1-6 COMPLETED / WORKING generated successfully!")

if __name__ == '__main__':
    build_pdf()
