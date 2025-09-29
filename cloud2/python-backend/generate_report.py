"""
Generate PDF reports for citizen applications
"""

import json
import sys
from datetime import datetime
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT


def generate_application_report(application_data, output_path):
    """
    Generate a PDF report for a citizen's application
    """
    doc = SimpleDocTemplate(output_path, pagesize=A4, 
                          rightMargin=72, leftMargin=72, 
                          topMargin=72, bottomMargin=18)
    
    story = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=20,
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    story.append(Paragraph("Public Welfare Scheme Application Report", title_style))
    story.append(Spacer(1, 12))
    
    # Application details
    app_info = [
        ['Application ID:', application_data.get('id', 'N/A')],
        ['Scheme Name:', application_data.get('schemeName', 'N/A')],
        ['Applicant Name:', application_data.get('applicantName', 'N/A')],
        ['Email:', application_data.get('applicantEmail', 'N/A')],
        ['Phone:', application_data.get('applicantPhone', 'N/A')],
        ['Age:', str(application_data.get('applicantAge', 'N/A'))],
        ['Address:', application_data.get('applicantAddress', 'N/A')],
        ['Family Income:', f"₹{application_data.get('familyIncome', 'N/A')}"],
        ['Application Status:', application_data.get('status', 'N/A').upper()],
        ['Applied On:', application_data.get('createdAt', 'N/A')],
        ['Last Updated:', application_data.get('updatedAt', 'N/A')]
    ]
    
    table = Table(app_info, colWidths=[2*inch, 4*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.grey),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('BACKGROUND', (1, 0), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(table)
    story.append(Spacer(1, 12))
    
    # Application reason
    story.append(Paragraph("Application Reason:", styles['Heading2']))
    story.append(Paragraph(application_data.get('applicationReason', 'N/A'), styles['Normal']))
    story.append(Spacer(1, 12))
    
    # Documents submitted
    if application_data.get('documents'):
        story.append(Paragraph("Documents Submitted:", styles['Heading2']))
        for doc in application_data['documents']:
            story.append(Paragraph(f"• {doc.get('name', 'Unknown Document')}", styles['Normal']))
        story.append(Spacer(1, 12))
    
    # Officer notes
    if application_data.get('officerNotes'):
        story.append(Paragraph("Officer Notes:", styles['Heading2']))
        story.append(Paragraph(application_data['officerNotes'], styles['Normal']))
        story.append(Spacer(1, 12))
    
    # Footer
    story.append(Spacer(1, 24))
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=8,
        alignment=TA_CENTER
    )
    story.append(Paragraph(f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", footer_style))
    story.append(Paragraph("Public Welfare Scheme Tracking System", footer_style))
    
    # Build PDF
    doc.build(story)
    print(f"Report generated successfully: {output_path}")


def generate_monthly_report(applications_data, output_path):
    """
    Generate a monthly summary report of all applications
    """
    doc = SimpleDocTemplate(output_path, pagesize=A4, 
                          rightMargin=72, leftMargin=72, 
                          topMargin=72, bottomMargin=18)
    
    story = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=20,
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    story.append(Paragraph("Monthly Application Summary Report", title_style))
    story.append(Spacer(1, 12))
    
    # Statistics
    total_apps = len(applications_data)
    approved_apps = len([app for app in applications_data if app.get('status') == 'approved'])
    rejected_apps = len([app for app in applications_data if app.get('status') == 'rejected'])
    pending_apps = len([app for app in applications_data if app.get('status') in ['applied', 'verified']])
    
    stats_data = [
        ['Total Applications:', str(total_apps)],
        ['Approved Applications:', str(approved_apps)],
        ['Rejected Applications:', str(rejected_apps)],
        ['Pending Applications:', str(pending_apps)],
        ['Approval Rate:', f"{(approved_apps/total_apps*100):.1f}%" if total_apps > 0 else "0%"]
    ]
    
    stats_table = Table(stats_data, colWidths=[3*inch, 2*inch])
    stats_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.grey),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('BACKGROUND', (1, 0), (-1, -1), colors.lightblue),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(stats_table)
    story.append(Spacer(1, 24))
    
    # Applications list
    story.append(Paragraph("Applications Summary:", styles['Heading2']))
    
    if applications_data:
        app_headers = ['Application ID', 'Applicant', 'Scheme', 'Status', 'Applied On']
        app_data = [app_headers]
        
        for app in applications_data:
            app_data.append([
                app.get('id', 'N/A')[:10] + '...' if len(app.get('id', '')) > 10 else app.get('id', 'N/A'),
                app.get('applicantName', 'N/A'),
                app.get('schemeName', 'N/A')[:20] + '...' if len(app.get('schemeName', '')) > 20 else app.get('schemeName', 'N/A'),
                app.get('status', 'N/A').upper(),
                app.get('createdAt', 'N/A')
            ])
        
        app_table = Table(app_data, colWidths=[1.5*inch, 1.5*inch, 2*inch, 1*inch, 1*inch])
        app_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        story.append(app_table)
    else:
        story.append(Paragraph("No applications found for this period.", styles['Normal']))
    
    # Footer
    story.append(Spacer(1, 24))
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=8,
        alignment=TA_CENTER
    )
    story.append(Paragraph(f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", footer_style))
    story.append(Paragraph("Public Welfare Scheme Tracking System", footer_style))
    
    # Build PDF
    doc.build(story)
    print(f"Monthly report generated successfully: {output_path}")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python generate_report.py <report_type> <data_file> [output_file]")
        print("Report types: application, monthly")
        sys.exit(1)
    
    report_type = sys.argv[1]
    data_file = sys.argv[2]
    output_file = sys.argv[3] if len(sys.argv) > 3 else f"{report_type}_report.pdf"
    
    try:
        with open(data_file, 'r') as f:
            data = json.load(f)
        
        if report_type == "application":
            generate_application_report(data, output_file)
        elif report_type == "monthly":
            generate_monthly_report(data, output_file)
        else:
            print(f"Unknown report type: {report_type}")
            sys.exit(1)
            
    except Exception as e:
        print(f"Error generating report: {str(e)}")
        sys.exit(1)