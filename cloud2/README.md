# Public Welfare Scheme Tracking Platform

A modern, cloud-based platform for citizens and officers to apply, track, and manage public welfare schemes, grievances, and documents. The system is designed for transparency, efficiency, and ease of use.

---

## Features

- **Citizen Portal**: Apply for welfare schemes, upload documents, track application status, and submit grievances.
- **Officer Dashboard**: Review, verify, approve/reject applications, manage users, and export data.
- **Scheme Browser**: Explore all available government schemes with eligibility, benefits, and required documents.
- **Document Management**: Secure cloud storage for all uploaded documents.
- **Grievance System**: Submit and track grievances with guaranteed response times.
- **Backend Integration**: Python Flask backend for advanced verification, reporting, and data export.
- **AI-Powered Scheme Recommendation** *(Coming Soon)*: Personalized scheme suggestions based on user profile and eligibility.

---

## Technology Stack & Packages

### Frontend

- **HTML5, CSS3** (Glassmorphism, Responsive Design)
- **JavaScript (ES6+)**
- **Firebase** (Realtime Database, Auth, Storage)
- **Vite** (for development, optional)
- **ReportLab** (PDF generation via backend)
- **Fetch API** (for backend integration)

### Backend (Python)

- **Flask** (`flask`, `flask-cors`)
- **ReportLab** (`reportlab`) – PDF report generation
- **firebase-admin** – Optional server-side Firebase integration
- **Werkzeug** – File handling
- **python-dotenv** – Environment variables

#### Python Packages (see `python-backend/requirements.txt`):

```
Flask==2.3.3
Flask-CORS==4.0.0
reportlab==4.0.4
firebase-admin==6.2.0
Werkzeug==2.3.7
python-dotenv==1.0.0
```

### Firebase

- **Realtime Database**: User, application, scheme, grievance, and document storage
- **Auth**: User authentication (citizen/officer roles)
- **Storage**: Document uploads

---

## Setup Instructions

1. **Clone the repository**  
   `git clone <repo-url>`

2. **Install Python requirements**  
   ```
   cd python-backend
   pip install -r requirements.txt
   ```

3. **Configure Firebase**  
   - Add your Firebase config to `js/firebase-config.js`
   - Set database rules in `firebase-database.rules.json` (for development: `.read`/`.write` = true)

4. **Run the Backend**  
   ```
   python run.py
   ```
   - Backend runs at `http://localhost:5000`
   - Frontend is served from the same port

5. **Access the Platform**  
   - Open `http://localhost:5000` in your browser

---

## Application Flowchart (Box Style)

```
+-------------------------+
|  User visits platform   |
+-------------------------+
            |
            v
+-------------------------+
| Is user registered?     |
+-------------------------+
      |           |
     No          Yes
      |           |
      v           v
+-------------------------+      +-------------------------+
| Register (Citizen/      |      |        Login            |
| Officer)                |      +-------------------------+
+-------------------------+                |
            |                              v
            v                    +-------------------------+
+-------------------------+      |      Role?              |
|        Login            |      +-------------------------+
+-------------------------+                |
            |                              |
            v                              v
+-------------------------+      +-------------------------+
|      Role?              |      | Officer Verified?       |
+-------------------------+      +-------------------------+
      |           |                  |           |
   Citizen     Officer             No          Yes
      |           |                  |           |
      v           v                  v           v
+-------------------------+      +-------------------------+
| Citizen Dashboard       |      | Officer Status Pending  |
+-------------------------+      +-------------------------+
      |           |                  |
      |           |                  v
      |           |      +-------------------------+
      |           |      | Officer Dashboard       |
      |           |      +-------------------------+
      |           |                  |
      v           v                  v
+-------------------------+      +-------------------------+
| Browse Schemes          |      | Review Applications     |
+-------------------------+      +-------------------------+
            |                              |
            v                              v
+-------------------------+      +-------------------------+
| Apply for Scheme        |      | Verify/Approve/Reject   |
+-------------------------+      +-------------------------+
            |                              |
            v                              v
+-------------------------+      +-------------------------+
| Upload Documents        |      | Export Data/Reports     |
+-------------------------+      +-------------------------+
            |                              |
            v                              v
+-------------------------+      +-------------------------+
| Submit Application      |      | Bulk Verification/      |
+-------------------------+      | Document Analysis       |
            |                   +-------------------------+
            v
+-------------------------+
| Track Status            |
+-------------------------+
            |
            v
+-------------------------+
| Submit Grievance        |
+-------------------------+
            |
            v
+-------------------------+
| View Profile            |
+-------------------------+
            |
            v
+-------------------------+
| Logout                  |
+-------------------------+

        [Future Feature]
+-------------------------+
| AI-Powered Scheme       |
| Recommendation         |
+-------------------------+
            |
            v
+-------------------------+
| Personalized Suggestions|
+-------------------------+
```

### Steps & Conditions

- **Registration**: Users choose role (citizen/officer). Officers require admin verification.
- **Login**: Redirects based on role and verification status.
- **Citizen Flow**: Browse schemes, apply, upload documents, track status, submit grievances, view profile.
- **Officer Flow**: Review applications, verify/approve/reject, export data, generate reports, analyze documents, manage users.
- **Backend Integration**: Python Flask endpoints for verification, reporting, export, analysis.
- **Future AI Feature**: AI will analyze user profile and recommend best-fit schemes.

---

## AI-Powered Scheme Recommendation *(Coming Soon)*

- The platform will use AI to analyze user profile, eligibility, and preferences.
- Citizens will receive personalized scheme suggestions.
- AI will explain why each scheme is recommended and guide users through the application process.

---

## Contribution & License

- Contributions welcome! Please open issues or submit PRs.
- Licensed under MIT.

---

## Contact

For support or queries, contact: [your-email@example.com]

# Button Navigation Flow Chart

Below is a summary of all button clicks and their navigation/return flow across all pages:

## login.html
- **Login Button:**  
  - On click: Attempts login via Firebase.  
  - Success: Redirects to dashboard.html (or main page).  
  - Failure: Shows error message.

- **Forgot Password Link:**  
  - On click: Opens password reset dialog or navigates to forgot-password.html.

- **Register Link:**  
  - On click: Navigates to register.html.

## register.html
- **Register Button:**  
  - On click: Attempts registration via Firebase.  
  - Success: Redirects to login.html or dashboard.html.  
  - Failure: Shows error message.

- **Login Link:**  
  - On click: Navigates to login.html.

## dashboard.html
- **Logout Button:**  
  - On click: Logs out user and redirects to login.html.

- **Other Navigation Buttons (e.g., Profile, Schemes, etc.):**  
  - On click: Navigates to respective pages (profile.html, schemes.html, etc.).

## forgot-password.html
- **Send Reset Link Button:**  
  - On click: Sends password reset email via Firebase.  
  - Success: Shows confirmation message.  
  - Failure: Shows error message.

- **Back to Login Link:**  
  - On click: Navigates to login.html.

---

## Flow Chart (Textual)

```
login.html
  ├── Login → dashboard.html (success) / error (failure)
  ├── Forgot Password → forgot-password.html
  └── Register → register.html

register.html
  ├── Register → dashboard.html (success) / error (failure)
  └── Login → login.html

dashboard.html
  ├── Logout → login.html
  ├── Profile → profile.html
  └── Schemes → schemes.html

forgot-password.html
  ├── Send Reset Link → confirmation / error
  └── Back to Login → login.html
```

> For each button, the navigation is handled via HTML links or JavaScript event handlers.  
> Update this chart as you add more pages or buttons.