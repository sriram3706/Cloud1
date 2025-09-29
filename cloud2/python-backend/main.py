"""
Main Flask application to control all Python backend utilities
and serve the frontend application
"""

import os
import json
import tempfile
from datetime import datetime
from flask import Flask, render_template, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
import firebase_admin
from firebase_admin import credentials, firestore, storage
from werkzeug.utils import secure_filename

# Import our utility modules
from generate_report import generate_application_report, generate_monthly_report
from verify_submission import verify_application
from export_data import export_applications_to_csv, export_schemes_to_csv, export_users_to_csv, export_grievances_to_csv

app = Flask(__name__, 
            static_folder='../',  # Serve static files from parent directory
            template_folder='../')  # Templates from parent directory
CORS(app)

# Configuration
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
app.config['UPLOAD_FOLDER'] = tempfile.gettempdir()

# Firebase Admin SDK initialization (optional - for server-side operations)
# Note: This would require a service account key file
# For now, we'll work with the client-side Firebase configuration

@app.route('/')
def index():
    """Serve the main index.html page"""
    return send_from_directory('..', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    """Serve static files (HTML, CSS, JS)"""
    return send_from_directory('..', filename)

@app.route('/api/health')
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'services': {
            'flask': 'running',
            'report_generation': 'available',
            'verification': 'available',
            'data_export': 'available'
        }
    })

@app.route('/api/generate-report', methods=['POST'])
def generate_report_endpoint():
    """Generate PDF report for application or monthly summary"""
    try:
        data = request.get_json()
        report_type = data.get('type', 'application')
        report_data = data.get('data', {})
        
        # Create temporary file for PDF output
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.pdf')
        temp_file.close()
        
        if report_type == 'application':
            generate_application_report(report_data, temp_file.name)
        elif report_type == 'monthly':
            generate_monthly_report(report_data, temp_file.name)
        else:
            return jsonify({'error': 'Invalid report type'}), 400
        
        # Return the PDF file
        return send_file(
            temp_file.name,
            as_attachment=True,
            download_name=f'{report_type}_report_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf',
            mimetype='application/pdf'
        )
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/verify-application', methods=['POST'])
def verify_application_endpoint():
    """Verify application submission"""
    try:
        data = request.get_json()
        application_data = data.get('application', {})
        scheme_data = data.get('scheme', None)
        
        # Perform verification
        verification_result = verify_application(application_data, scheme_data)
        
        return jsonify({
            'success': True,
            'verification': verification_result
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/export-data', methods=['POST'])
def export_data_endpoint():
    """Export data to CSV format"""
    try:
        data = request.get_json()
        export_type = data.get('type', 'applications')
        export_data = data.get('data', [])
        
        # Create temporary file for CSV output
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.csv', mode='w')
        temp_file.close()
        
        if export_type == 'applications':
            export_applications_to_csv(export_data, temp_file.name)
        elif export_type == 'schemes':
            export_schemes_to_csv(export_data, temp_file.name)
        elif export_type == 'users':
            export_users_to_csv(export_data, temp_file.name)
        elif export_type == 'grievances':
            export_grievances_to_csv(export_data, temp_file.name)
        else:
            return jsonify({'error': 'Invalid export type'}), 400
        
        # Return the CSV file
        return send_file(
            temp_file.name,
            as_attachment=True,
            download_name=f'{export_type}_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv',
            mimetype='text/csv'
        )
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/bulk-verify', methods=['POST'])
def bulk_verify_endpoint():
    """Bulk verify multiple applications"""
    try:
        data = request.get_json()
        applications = data.get('applications', [])
        schemes = data.get('schemes', {})
        
        results = []
        for app in applications:
            scheme_data = schemes.get(app.get('schemeId'))
            verification_result = verify_application(app, scheme_data)
            results.append({
                'applicationId': app.get('id'),
                'verification': verification_result
            })
        
        return jsonify({
            'success': True,
            'results': results,
            'summary': {
                'total': len(results),
                'passed': len([r for r in results if r['verification']['status'] == 'PASSED']),
                'failed': len([r for r in results if r['verification']['status'] == 'FAILED']),
                'warnings': len([r for r in results if r['verification']['status'] == 'PASSED_WITH_WARNINGS'])
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/application-stats', methods=['POST'])
def application_stats_endpoint():
    """Generate application statistics"""
    try:
        data = request.get_json()
        applications = data.get('applications', [])
        
        # Calculate statistics
        total_apps = len(applications)
        status_counts = {}
        scheme_counts = {}
        monthly_counts = {}
        
        for app in applications:
            # Status distribution
            status = app.get('status', 'unknown')
            status_counts[status] = status_counts.get(status, 0) + 1
            
            # Scheme distribution
            scheme = app.get('schemeName', 'unknown')
            scheme_counts[scheme] = scheme_counts.get(scheme, 0) + 1
            
            # Monthly distribution
            created_at = app.get('createdAt')
            if created_at:
                # Assuming createdAt is a timestamp or date string
                try:
                    if isinstance(created_at, dict) and 'seconds' in created_at:
                        month = datetime.fromtimestamp(created_at['seconds']).strftime('%Y-%m')
                    else:
                        month = datetime.fromisoformat(str(created_at)).strftime('%Y-%m')
                    monthly_counts[month] = monthly_counts.get(month, 0) + 1
                except:
                    monthly_counts['unknown'] = monthly_counts.get('unknown', 0) + 1
        
        # Calculate approval rate
        approved = status_counts.get('approved', 0)
        approval_rate = (approved / total_apps * 100) if total_apps > 0 else 0
        
        stats = {
            'total_applications': total_apps,
            'approval_rate': round(approval_rate, 2),
            'status_distribution': status_counts,
            'scheme_distribution': scheme_counts,
            'monthly_distribution': monthly_counts,
            'top_schemes': sorted(scheme_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        }
        
        return jsonify({
            'success': True,
            'statistics': stats
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/document-analysis', methods=['POST'])
def document_analysis_endpoint():
    """Analyze uploaded documents for completeness"""
    try:
        data = request.get_json()
        applications = data.get('applications', [])
        
        analysis = {
            'total_applications': len(applications),
            'applications_with_documents': 0,
            'applications_without_documents': 0,
            'document_types': {},
            'missing_documents': [],
            'document_issues': []
        }
        
        for app in applications:
            documents = app.get('documents', [])
            
            if documents:
                analysis['applications_with_documents'] += 1
                
                # Count document types
                for doc in documents:
                    doc_type = doc.get('name', 'unknown')
                    analysis['document_types'][doc_type] = analysis['document_types'].get(doc_type, 0) + 1
                    
                    # Check for issues
                    if not doc.get('url'):
                        analysis['document_issues'].append({
                            'applicationId': app.get('id'),
                            'issue': f'Missing URL for document: {doc_type}'
                        })
            else:
                analysis['applications_without_documents'] += 1
                analysis['missing_documents'].append({
                    'applicationId': app.get('id'),
                    'applicantName': app.get('applicantName', 'Unknown')
                })
        
        return jsonify({
            'success': True,
            'analysis': analysis
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors by serving the 404.html page"""
    return send_from_directory('..', '404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("🚀 Starting Public Welfare Scheme Tracking Platform")
    print("📊 Backend services available:")
    print("   - Report Generation: /api/generate-report")
    print("   - Application Verification: /api/verify-application")
    print("   - Data Export: /api/export-data")
    print("   - Bulk Verification: /api/bulk-verify")
    print("   - Application Statistics: /api/application-stats")
    print("   - Document Analysis: /api/document-analysis")
    print("🌐 Frontend served at: http://localhost:5000")
    print("💡 Health check: http://localhost:5000/api/health")
    
    # Run the Flask application
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True,
        threaded=True
    )