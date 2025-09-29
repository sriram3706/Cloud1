"""
Verify application submissions for basic eligibility and document structure
"""

import json
import sys
import re
from datetime import datetime


def verify_personal_info(application_data):
    """
    Verify personal information completeness and format
    """
    errors = []
    warnings = []
    
    # Check required fields
    required_fields = ['applicantName', 'applicantEmail', 'applicantPhone', 'applicantAge']
    for field in required_fields:
        if not application_data.get(field):
            errors.append(f"Missing required field: {field}")
    
    # Validate email format
    email = application_data.get('applicantEmail', '')
    if email and not re.match(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', email):
        errors.append("Invalid email format")
    
    # Validate phone number
    phone = application_data.get('applicantPhone', '')
    if phone and not re.match(r'^[+]?[\d\s\-\(\)]{10,15}$', phone):
        warnings.append("Phone number format may be invalid")
    
    # Validate age
    age = application_data.get('applicantAge')
    if age:
        try:
            age_int = int(age)
            if age_int < 0 or age_int > 120:
                errors.append("Age must be between 0 and 120")
        except (ValueError, TypeError):
            errors.append("Age must be a valid number")
    
    return errors, warnings


def verify_scheme_eligibility(application_data, scheme_data):
    """
    Basic eligibility verification based on scheme requirements
    """
    errors = []
    warnings = []
    
    # Check family income limits for certain schemes
    scheme_name = application_data.get('schemeName', '').lower()
    family_income = application_data.get('familyIncome', 0)
    
    income_limits = {
        'pradhan mantri awas yojana': 600000,  # 6 lakh
        'ayushman bharat scheme': 500000,      # 5 lakh
        'beti bachao beti padhao': 800000      # 8 lakh
    }
    
    if scheme_name in income_limits:
        if family_income > income_limits[scheme_name]:
            warnings.append(f"Family income (₹{family_income}) exceeds typical limit for {scheme_name}")
    
    # Age-based eligibility
    age = application_data.get('applicantAge', 0)
    if 'beti bachao beti padhao' in scheme_name and age > 18:
        warnings.append("Age may exceed eligibility for girl child schemes")
    
    return errors, warnings


def verify_document_completeness(application_data, scheme_data):
    """
    Verify that all required documents are submitted
    """
    errors = []
    warnings = []
    
    required_docs = scheme_data.get('documents', [])
    submitted_docs = application_data.get('documents', [])
    
    if not submitted_docs:
        errors.append("No documents submitted")
        return errors, warnings
    
    submitted_doc_names = [doc.get('name', '').lower() for doc in submitted_docs]
    
    for required_doc in required_docs:
        if required_doc.lower() not in submitted_doc_names:
            errors.append(f"Missing required document: {required_doc}")
    
    # Check document file sizes and types
    for doc in submitted_docs:
        if 'url' not in doc:
            errors.append(f"Document {doc.get('name', 'Unknown')} has no download URL")
        
        if 'fileName' in doc:
            file_name = doc['fileName'].lower()
            valid_extensions = ['.pdf', '.jpg', '.jpeg', '.png']
            if not any(file_name.endswith(ext) for ext in valid_extensions):
                warnings.append(f"Document {doc.get('name', 'Unknown')} may have invalid file type")
    
    return errors, warnings


def verify_application_reason(application_data):
    """
    Verify application reason is provided and adequate
    """
    errors = []
    warnings = []
    
    reason = application_data.get('applicationReason', '').strip()
    
    if not reason:
        errors.append("Application reason is required")
    elif len(reason) < 50:
        warnings.append("Application reason is very brief, consider providing more details")
    elif len(reason) > 1000:
        warnings.append("Application reason is very long, consider being more concise")
    
    return errors, warnings


def verify_application(application_data, scheme_data=None):
    """
    Main verification function
    """
    all_errors = []
    all_warnings = []
    
    # Verify personal information
    errors, warnings = verify_personal_info(application_data)
    all_errors.extend(errors)
    all_warnings.extend(warnings)
    
    # Verify scheme eligibility
    if scheme_data:
        errors, warnings = verify_scheme_eligibility(application_data, scheme_data)
        all_errors.extend(errors)
        all_warnings.extend(warnings)
        
        # Verify document completeness
        errors, warnings = verify_document_completeness(application_data, scheme_data)
        all_errors.extend(errors)
        all_warnings.extend(warnings)
    
    # Verify application reason
    errors, warnings = verify_application_reason(application_data)
    all_errors.extend(errors)
    all_warnings.extend(warnings)
    
    # Determine overall status
    if all_errors:
        status = "FAILED"
    elif all_warnings:
        status = "PASSED_WITH_WARNINGS"
    else:
        status = "PASSED"
    
    return {
        "status": status,
        "errors": all_errors,
        "warnings": all_warnings,
        "verified_at": datetime.now().isoformat(),
        "verification_summary": {
            "total_checks": len(all_errors) + len(all_warnings),
            "critical_issues": len(all_errors),
            "warnings": len(all_warnings)
        }
    }


def generate_verification_report(verification_result, output_file):
    """
    Generate a detailed verification report
    """
    report = {
        "verification_result": verification_result,
        "recommendations": []
    }
    
    # Add recommendations based on errors and warnings
    if verification_result["errors"]:
        report["recommendations"].append("Please address all critical errors before resubmitting")
    
    if verification_result["warnings"]:
        report["recommendations"].append("Review warnings and update application if necessary")
    
    if verification_result["status"] == "PASSED":
        report["recommendations"].append("Application is ready for officer review")
    
    # Write report to file
    with open(output_file, 'w') as f:
        json.dump(report, f, indent=2)
    
    print(f"Verification report generated: {output_file}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python verify_submission.py <application_data_file> [scheme_data_file] [output_file]")
        sys.exit(1)
    
    application_file = sys.argv[1]
    scheme_file = sys.argv[2] if len(sys.argv) > 2 else None
    output_file = sys.argv[3] if len(sys.argv) > 3 else "verification_report.json"
    
    try:
        # Load application data
        with open(application_file, 'r') as f:
            application_data = json.load(f)
        
        # Load scheme data if provided
        scheme_data = None
        if scheme_file:
            with open(scheme_file, 'r') as f:
                scheme_data = json.load(f)
        
        # Verify application
        result = verify_application(application_data, scheme_data)
        
        # Generate report
        generate_verification_report(result, output_file)
        
        # Print summary
        print(f"\nVerification Status: {result['status']}")
        print(f"Critical Issues: {len(result['errors'])}")
        print(f"Warnings: {len(result['warnings'])}")
        
        if result['errors']:
            print("\nCritical Errors:")
            for error in result['errors']:
                print(f"  - {error}")
        
        if result['warnings']:
            print("\nWarnings:")
            for warning in result['warnings']:
                print(f"  - {warning}")
                
    except Exception as e:
        print(f"Error during verification: {str(e)}")
        sys.exit(1)