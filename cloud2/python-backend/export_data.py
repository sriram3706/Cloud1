"""
Export Firestore applications data to CSV format
"""

import json
import csv
import sys
from datetime import datetime


def flatten_document_data(documents):
    """
    Flatten document data for CSV export
    """
    if not documents:
        return "", ""
    
    doc_names = [doc.get('name', 'Unknown') for doc in documents]
    doc_urls = [doc.get('url', 'No URL') for doc in documents]
    
    return "; ".join(doc_names), "; ".join(doc_urls)


def export_applications_to_csv(applications_data, output_file):
    """
    Export applications data to CSV format
    """
    if not applications_data:
        print("No applications data to export")
        return
    
    # Define CSV headers
    headers = [
        'Application ID',
        'Scheme Name',
        'Applicant Name',
        'Applicant Email',
        'Applicant Phone',
        'Applicant Age',
        'Applicant Address',
        'Family Income',
        'Application Reason',
        'Status',
        'Applied Date',
        'Last Updated',
        'Documents Submitted',
        'Document URLs',
        'Officer Notes'
    ]
    
    # Open CSV file for writing
    with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.writer(csvfile)
        
        # Write headers
        writer.writerow(headers)
        
        # Write data rows
        for app in applications_data:
            # Flatten document data
            doc_names, doc_urls = flatten_document_data(app.get('documents', []))
            
            # Format dates
            created_at = app.get('createdAt', 'N/A')
            updated_at = app.get('updatedAt', 'N/A')
            
            # Create row data
            row = [
                app.get('id', 'N/A'),
                app.get('schemeName', 'N/A'),
                app.get('applicantName', 'N/A'),
                app.get('applicantEmail', 'N/A'),
                app.get('applicantPhone', 'N/A'),
                app.get('applicantAge', 'N/A'),
                app.get('applicantAddress', 'N/A'),
                app.get('familyIncome', 'N/A'),
                app.get('applicationReason', 'N/A'),
                app.get('status', 'N/A'),
                created_at,
                updated_at,
                doc_names,
                doc_urls,
                app.get('officerNotes', 'N/A')
            ]
            
            writer.writerow(row)
    
    print(f"Applications exported to CSV: {output_file}")
    print(f"Total applications exported: {len(applications_data)}")


def export_schemes_to_csv(schemes_data, output_file):
    """
    Export schemes data to CSV format
    """
    if not schemes_data:
        print("No schemes data to export")
        return
    
    # Define CSV headers
    headers = [
        'Scheme ID',
        'Scheme Name',
        'Category',
        'Description',
        'Eligibility',
        'Benefits',
        'Required Documents'
    ]
    
    # Open CSV file for writing
    with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.writer(csvfile)
        
        # Write headers
        writer.writerow(headers)
        
        # Write data rows
        for scheme in schemes_data:
            # Join documents list
            documents = "; ".join(scheme.get('documents', []))
            
            # Create row data
            row = [
                scheme.get('id', 'N/A'),
                scheme.get('name', 'N/A'),
                scheme.get('category', 'N/A'),
                scheme.get('description', 'N/A'),
                scheme.get('eligibility', 'N/A'),
                scheme.get('benefits', 'N/A'),
                documents
            ]
            
            writer.writerow(row)
    
    print(f"Schemes exported to CSV: {output_file}")
    print(f"Total schemes exported: {len(schemes_data)}")


def export_users_to_csv(users_data, output_file):
    """
    Export users data to CSV format
    """
    if not users_data:
        print("No users data to export")
        return
    
    # Define CSV headers
    headers = [
        'User ID',
        'Name',
        'Email',
        'Phone',
        'Role',
        'Registration Date',
        'Last Updated'
    ]
    
    # Open CSV file for writing
    with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.writer(csvfile)
        
        # Write headers
        writer.writerow(headers)
        
        # Write data rows
        for user in users_data:
            # Format dates
            created_at = user.get('createdAt', 'N/A')
            updated_at = user.get('updatedAt', 'N/A')
            
            # Create row data
            row = [
                user.get('id', 'N/A'),
                user.get('name', 'N/A'),
                user.get('email', 'N/A'),
                user.get('phone', 'N/A'),
                user.get('role', 'N/A'),
                created_at,
                updated_at
            ]
            
            writer.writerow(row)
    
    print(f"Users exported to CSV: {output_file}")
    print(f"Total users exported: {len(users_data)}")


def export_grievances_to_csv(grievances_data, output_file):
    """
    Export grievances data to CSV format
    """
    if not grievances_data:
        print("No grievances data to export")
        return
    
    # Define CSV headers
    headers = [
        'Grievance ID',
        'User Email',
        'Type',
        'Subject',
        'Description',
        'Priority',
        'Status',
        'Related Application',
        'Submitted Date',
        'Last Updated',
        'Response'
    ]
    
    # Open CSV file for writing
    with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
        writer = csv.writer(csvfile)
        
        # Write headers
        writer.writerow(headers)
        
        # Write data rows
        for grievance in grievances_data:
            # Format dates
            created_at = grievance.get('createdAt', 'N/A')
            updated_at = grievance.get('updatedAt', 'N/A')
            
            # Create row data
            row = [
                grievance.get('id', 'N/A'),
                grievance.get('userEmail', 'N/A'),
                grievance.get('type', 'N/A'),
                grievance.get('subject', 'N/A'),
                grievance.get('description', 'N/A'),
                grievance.get('priority', 'N/A'),
                grievance.get('status', 'N/A'),
                grievance.get('relatedApplication', 'N/A'),
                created_at,
                updated_at,
                grievance.get('response', 'N/A')
            ]
            
            writer.writerow(row)
    
    print(f"Grievances exported to CSV: {output_file}")
    print(f"Total grievances exported: {len(grievances_data)}")


def generate_summary_report(data, output_file):
    """
    Generate a summary report of exported data
    """
    summary = {
        "export_date": datetime.now().isoformat(),
        "total_applications": len(data.get('applications', [])),
        "total_schemes": len(data.get('schemes', [])),
        "total_users": len(data.get('users', [])),
        "total_grievances": len(data.get('grievances', [])),
        "statistics": {}
    }
    
    # Application statistics
    applications = data.get('applications', [])
    if applications:
        status_counts = {}
        for app in applications:
            status = app.get('status', 'unknown')
            status_counts[status] = status_counts.get(status, 0) + 1
        summary["statistics"]["application_status"] = status_counts
    
    # User statistics
    users = data.get('users', [])
    if users:
        role_counts = {}
        for user in users:
            role = user.get('role', 'unknown')
            role_counts[role] = role_counts.get(role, 0) + 1
        summary["statistics"]["user_roles"] = role_counts
    
    # Grievance statistics
    grievances = data.get('grievances', [])
    if grievances:
        grievance_counts = {}
        for grievance in grievances:
            gtype = grievance.get('type', 'unknown')
            grievance_counts[gtype] = grievance_counts.get(gtype, 0) + 1
        summary["statistics"]["grievance_types"] = grievance_counts
    
    # Write summary to file
    with open(output_file, 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f"Summary report generated: {output_file}")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python export_data.py <data_type> <input_file> [output_file]")
        print("Data types: applications, schemes, users, grievances, all")
        sys.exit(1)
    
    data_type = sys.argv[1]
    input_file = sys.argv[2]
    output_file = sys.argv[3] if len(sys.argv) > 3 else f"{data_type}_export.csv"
    
    try:
        # Load data from JSON file
        with open(input_file, 'r') as f:
            data = json.load(f)
        
        # Export based on data type
        if data_type == "applications":
            export_applications_to_csv(data, output_file)
        elif data_type == "schemes":
            export_schemes_to_csv(data, output_file)
        elif data_type == "users":
            export_users_to_csv(data, output_file)
        elif data_type == "grievances":
            export_grievances_to_csv(data, output_file)
        elif data_type == "all":
            # Export all data types
            if isinstance(data, dict):
                if 'applications' in data:
                    export_applications_to_csv(data['applications'], 'applications_export.csv')
                if 'schemes' in data:
                    export_schemes_to_csv(data['schemes'], 'schemes_export.csv')
                if 'users' in data:
                    export_users_to_csv(data['users'], 'users_export.csv')
                if 'grievances' in data:
                    export_grievances_to_csv(data['grievances'], 'grievances_export.csv')
                
                # Generate summary report
                generate_summary_report(data, 'export_summary.json')
            else:
                print("Data format not supported for 'all' export")
        else:
            print(f"Unknown data type: {data_type}")
            sys.exit(1)
            
    except Exception as e:
        print(f"Error exporting data: {str(e)}")
        sys.exit(1)