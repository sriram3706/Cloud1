/**
 * Backend integration utilities for calling Python Flask endpoints
 */

const BACKEND_BASE_URL = 'http://localhost:5000/api';

class BackendService {
    constructor() {
        this.baseUrl = BACKEND_BASE_URL;
    }

    /**
     * Make HTTP request to backend
     */
    async makeRequest(endpoint, method = 'GET', data = null) {
        const url = `${this.baseUrl}${endpoint}`;
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            },
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(url, options);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // Check if response is JSON or file
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            } else {
                return response; // Return response object for file downloads
            }
        } catch (error) {
            console.error(`Backend request failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Generate PDF report
     */
    async generateReport(type, data) {
        try {
            const response = await this.makeRequest('/generate-report', 'POST', {
                type: type,
                data: data
            });

            // Handle file download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${type}_report_${new Date().toISOString().split('T')[0]}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            return { success: true, message: 'Report generated successfully' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Verify application
     */
    async verifyApplication(applicationData, schemeData = null) {
        return await this.makeRequest('/verify-application', 'POST', {
            application: applicationData,
            scheme: schemeData
        });
    }

    /**
     * Export data to CSV
     */
    async exportData(type, data) {
        try {
            const response = await this.makeRequest('/export-data', 'POST', {
                type: type,
                data: data
            });

            // Handle file download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${type}_export_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            return { success: true, message: 'Data exported successfully' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Bulk verify applications
     */
    async bulkVerifyApplications(applications, schemes) {
        return await this.makeRequest('/bulk-verify', 'POST', {
            applications: applications,
            schemes: schemes
        });
    }

    /**
     * Get application statistics
     */
    async getApplicationStats(applications) {
        return await this.makeRequest('/application-stats', 'POST', {
            applications: applications
        });
    }

    /**
     * Analyze documents
     */
    async analyzeDocuments(applications) {
        return await this.makeRequest('/document-analysis', 'POST', {
            applications: applications
        });
    }

    /**
     * Check backend health
     */
    async healthCheck() {
        try {
            return await this.makeRequest('/health');
        } catch (error) {
            return { status: 'unhealthy', error: error.message };
        }
    }
}

// Create global instance
const backendService = new BackendService();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BackendService;
}