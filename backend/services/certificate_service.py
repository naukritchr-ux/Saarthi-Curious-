import os
from datetime import datetime
from typing import Optional

from jinja2 import Environment, FileSystemLoader, select_autoescape
import os

os.environ["WEASYPRINT_DLL_DIRECTORIES"] = r"C:\msys64\ucrt64\bin"

from datetime import datetime
from typing import Optional

class CertificateService:
    """
    Generate learner completion certificates as PDF files.
    """

    def __init__(self):
        template_dir = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "certificate_templates"
        )

        self.env = Environment(
            loader=FileSystemLoader(template_dir),
            autoescape=select_autoescape(["html", "xml"])
        )

    def render_certificate_html(
        self,
        recipient_name: str,
        program_name: str,
        completion_date: datetime,
        certificate_number: str,
        issued_at: Optional[datetime] = None,
    ) -> str:

        if issued_at is None:
            issued_at = datetime.now()

        template = self.env.get_template("certificate.html")

        formatted_completion_date = completion_date.strftime("%d %B %Y")
        formatted_issue_date = issued_at.strftime("%d %B %Y")

        context = {
            "recipient_name": recipient_name,
            "program_name": program_name,
            "completion_date": formatted_completion_date,
            "certificate_number": certificate_number,
            "issued_at": formatted_issue_date,
        }

        return template.render(**context)

    def html_to_pdf(self, html_content: str) -> bytes:
        """
        Convert HTML certificate into a real PDF.
        """

        # -------------------------------------------------
        # Try WeasyPrint first
        # -------------------------------------------------
        try:
            from weasyprint import HTML

            template_dir = os.path.join(
                os.path.dirname(os.path.dirname(__file__)),
                "certificate_templates"
            )

            pdf_bytes = HTML(
                string=html_content,
                base_url=template_dir
            ).write_pdf()

            if not pdf_bytes.startswith(b"%PDF"):
                raise RuntimeError(
                    "WeasyPrint did not generate a valid PDF."
                )

            return pdf_bytes

        except ImportError as e:
            print("WeasyPrint is not installed:", e)

        except Exception as e:
            print("WeasyPrint certificate generation error:", e)

        # -------------------------------------------------
        # Try pdfkit as fallback
        # -------------------------------------------------
        try:
            import pdfkit

            wkhtmltopdf_path = os.getenv("WKHTMLTOPDF_PATH")

            if wkhtmltopdf_path and os.path.exists(wkhtmltopdf_path):

                config = pdfkit.configuration(
                    wkhtmltopdf=wkhtmltopdf_path
                )

                pdf_bytes = pdfkit.from_string(
                    html_content,
                    False,
                    configuration=config
                )

            else:

                pdf_bytes = pdfkit.from_string(
                    html_content,
                    False
                )

            if not pdf_bytes.startswith(b"%PDF"):
                raise RuntimeError(
                    "pdfkit did not generate a valid PDF."
                )

            return pdf_bytes

        except Exception as e:
            print("pdfkit error:", e)

        raise RuntimeError("Neither WeasyPrint nor pdfkit could render the PDF.")

    def generate_reportlab_pdf(
        self,
        recipient_name: str,
        program_name: str,
        completion_date: datetime,
        certificate_number: str,
        issued_at: Optional[datetime] = None,
    ) -> bytes:
        """
        Pure-Python PDF generator using ReportLab paired with the official
        `certificate_template.jpg` so generated PDFs match `certificate.html`
        pixel-for-pixel even when WeasyPrint/wkhtmltopdf are unavailable.
        """
        import io
        from reportlab.lib import colors
        from reportlab.pdfbase.pdfmetrics import stringWidth
        from reportlab.pdfgen import canvas

        if issued_at is None:
            issued_at = datetime.utcnow()

        def _fmt_date(val) -> str:
            if hasattr(val, "strftime"):
                return val.strftime("%d %B %Y")
            s = str(val or "").strip()
            return s or datetime.utcnow().strftime("%d %B %Y")

        buffer = io.BytesIO()
        width, height = 1000, 750
        c = canvas.Canvas(buffer, pagesize=(width, height))

        template_img = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "certificate_templates",
            "certificate_template.jpg",
        )

        # 1. Official Talent Corner "Certificate Of Appreciation" backdrop
        if os.path.exists(template_img):
            c.drawImage(template_img, 0, 0, width=width, height=height)

        # 2. White cover masks hiding the static sample details on template JPG
        c.setFillColor(colors.white)
        c.setStrokeColor(colors.white)
        # .sample-text-cover: left: 245px, top: 300px, width: 570px, height: 185px
        c.rect(245, height - 300 - 185, 570, 185, stroke=0, fill=1)
        # .old-program-period-cover: left: 245px, top: 430px, width: 570px, height: 70px
        c.rect(245, height - 430 - 70, 570, 70, stroke=0, fill=1)
        # .old-date-cover: clipped polygon preserving diagonal corner ribbon
        date_cover = c.beginPath()
        date_cover.moveTo(610, height - 645)
        date_cover.lineTo(940, height - 645)
        date_cover.lineTo(610 + 330 * 0.88, height - 693)
        date_cover.lineTo(610, height - 693)
        date_cover.close()
        c.drawPath(date_cover, stroke=0, fill=1)

        # 3. Dynamic certificate content matching certificate.html layout
        center_x = 245 + 570 / 2.0
        max_text_w = 550.0
        c.setFillColor(colors.HexColor("#111111"))

        c.setFont("Times-Italic", 20)
        c.drawCentredString(center_x, height - 320, "awarded to")

        rec_text = str(recipient_name or "").strip() or "Learner"
        rec_size = 31
        while rec_size > 18 and stringWidth(rec_text, "Times-BoldItalic", rec_size) > max_text_w:
            rec_size -= 1
        c.setFont("Times-BoldItalic", rec_size)
        c.drawCentredString(center_x, height - 358, rec_text)

        prog_text = str(program_name or "").strip() or "Enterprise Program"
        prog_size = 21
        while prog_size > 14 and stringWidth(prog_text, "Times-BoldItalic", prog_size) > max_text_w:
            prog_size -= 1
        c.setFont("Times-BoldItalic", prog_size)
        c.drawCentredString(center_x, height - 392, prog_text)

        c.setFont("Times-Italic", 18)
        c.drawCentredString(
            center_x,
            height - 422,
            "For the successful completion of the program",
        )

        # 4. Date (issued_at) & Certificate No
        iss_str = _fmt_date(issued_at)
        c.setFont("Times-Italic", 17)
        c.drawString(635, height - 664, f"Date: {iss_str}")

        c.setFont("Helvetica", 8)
        c.setFillColor(colors.HexColor("#555555"))
        c.drawRightString(848, 9, f"Certificate No: {certificate_number}")

        c.showPage()
        c.save()
        buffer.seek(0)
        return buffer.getvalue()

    def generate_certificate(
        self,
        recipient_name: str,
        program_name: str,
        completion_date: datetime,
        certificate_number: str,
        issued_at: Optional[datetime] = None,
    ) -> bytes:
        """
        Generate the complete certificate PDF.
        Tries HTML->PDF engine first; falls back to ReportLab.
        """
        try:
            html_content = self.render_certificate_html(
                recipient_name=recipient_name,
                program_name=program_name,
                completion_date=completion_date,
                certificate_number=certificate_number,
                issued_at=issued_at,
            )
            return self.html_to_pdf(html_content)
        except Exception as e:
            print(f"HTML PDF engine failed ({e}), using ReportLab generator.")
            return self.generate_reportlab_pdf(
                recipient_name=recipient_name,
                program_name=program_name,
                completion_date=completion_date,
                certificate_number=certificate_number,
                issued_at=issued_at,
            )