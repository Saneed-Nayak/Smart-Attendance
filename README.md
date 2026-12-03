# Smart Attendance System

A modern, feature-rich attendance management web application with Google Sheets integration. Built with React, TypeScript, and Tailwind CSS.

![Smart Attendance System](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react) 
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.2-38B2AC?style=for-the-badge&logo=tailwind-css)

## ✨ Features

### Core Features....
- 🔐 **Admin-Only Access** - Secure login system for administrators
- 👨‍🎓 **Student Management** - Add, edit, and remove students
- 📋 **Attendance Tracking** - Mark attendance with Present (P) / Absent (A)
- 📊 **Dashboard Analytics** - Real-time statistics and insights
- 📅 **Daily & Weekly Views** - Flexible attendance marking options
- 🔍 **Search Functionality** - Quick student lookup by name or USN
- 📥 **Excel Export** - Download attendance data in Excel format
- ☁️ **Google Sheets Sync** - Automatic synchronization with Google Sheets

### UI/UX Features
- 🎨 **Modern Glassmorphism Design** - Beautiful, modern interface
- 📱 **Fully Responsive** - Works on desktop, tablet, and mobile
- ✨ **Smooth Animations** - Framer Motion powered transitions
- 🔔 **Toast Notifications** - Real-time feedback for actions
- 🌙 **Dark Theme** - Eye-friendly dark color scheme

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. **Clone or download the project**
   ```bash
   git clone <repository-url>
   cd smart-attendance-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   Navigate to `http://localhost:5173`

### Default Login Credentials
- **Username:** `admin`
- **Password:** `admin123`

## 📁 Project Structure

```
smart-attendance-system/
├── public/
│   └── favicon.svg          # App favicon
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Modal.tsx        # Modal dialog component
│   │   ├── Sidebar.tsx      # Navigation sidebar
│   │   ├── StatsCard.tsx    # Statistics card
│   │   ├── Toast.tsx        # Toast notifications
│   │   └── LoadingSpinner.tsx
│   ├── context/
│   │   └── AppContext.tsx   # Global state management
│   ├── data/
│   │   └── students.ts      # Preloaded student data
│   ├── pages/
│   │   ├── LoginPage.tsx    # Admin login page
│   │   ├── DashboardPage.tsx # Main dashboard
│   │   ├── AttendancePage.tsx # Attendance management
│   │   ├── StudentsPage.tsx  # Student management
│   │   └── SettingsPage.tsx  # Configuration
│   ├── types/
│   │   └── index.ts         # TypeScript interfaces
│   ├── utils/
│   │   ├── dateUtils.ts     # Date formatting utilities
│   │   └── exportUtils.ts   # Excel/CSV export
│   ├── App.tsx              # Main application
│   ├── main.tsx             # Entry point
│   └── index.css            # Global styles
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

## 🔧 Google Sheets Integration

### Setup Instructions

1. **Create a Google Sheet**
   - Go to [Google Sheets](https://sheets.google.com)
   - Create a new blank spreadsheet

2. **Open Apps Script**
   - In your Google Sheet, go to `Extensions` → `Apps Script`
   - Delete any existing code

3. **Copy the Apps Script Code**
   - The code is available in the Settings page of the application
   - Copy and paste it into the Apps Script editor

4. **Deploy as Web App**
   - Click `Deploy` → `New deployment`
   - Select type: `Web app`
   - Set `Execute as` to `Me`
   - Set `Who has access` to `Anyone`
   - Click `Deploy`
   - Copy the Web App URL

5. **Configure in Application**
   - Go to Settings page
   - Paste the Web App URL in the Apps Script URL field
   - Click `Save Settings`

### Apps Script Code

```javascript
// Google Apps Script for Smart Attendance System

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    if (data.action === 'sync') {
      syncData(sheet, data.students, data.attendance);
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        message: 'Data synced successfully'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: 'Invalid action'
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function syncData(sheet, students, attendance) {
  sheet.clear();
  
  const dates = [...new Set(attendance.map(a => a.date))].sort();
  const headers = ['Name', 'USN', ...dates.map(d => formatDate(d))];
  
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#4F46E5');
  headerRange.setFontColor('#FFFFFF');
  
  const rows = students.map(student => {
    const row = [student.name, student.usn];
    dates.forEach(date => {
      const record = attendance.find(a => a.studentId === student.id && a.date === date);
      row.push(record?.status || '');
    });
    return row;
  });
  
  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
  
  // Color code attendance
  for (let i = 0; i < students.length; i++) {
    for (let j = 0; j < dates.length; j++) {
      const cell = sheet.getRange(i + 2, j + 3);
      const value = cell.getValue();
      if (value === 'P') {
        cell.setBackground('#10B981').setFontColor('#FFFFFF');
      } else if (value === 'A') {
        cell.setBackground('#EF4444').setFontColor('#FFFFFF');
      }
    }
  }
  
  sheet.autoResizeColumns(1, headers.length);
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  return day + '-' + month;
}
```

## 📊 Usage Guide

### Adding Students
1. Navigate to `Students` page
2. Click `Add Student` button
3. Enter student name and USN
4. Click `Add Student` to save

### Marking Attendance
1. Navigate to `Attendance` page
2. Select the date using the date navigator
3. Click `P` for Present or `A` for Absent
4. Use `Mark All Present/Absent` for bulk marking

### Exporting Data
1. Go to `Dashboard` page
2. Click `Export to Excel` button
3. The file will download automatically

### Syncing with Google Sheets
1. Configure Google Sheets integration in `Settings`
2. Click `Sync with Sheets` button
3. Data will be pushed to your Google Sheet

## 🎨 Customization

### Changing Theme Colors
Edit `src/index.css` to modify the color scheme:
```css
/* Primary gradient colors */
--primary-from: #6366f1;
--primary-to: #8b5cf6;
```

### Adding New Pages
1. Create a new page component in `src/pages/`
2. Add the route in `src/App.tsx`
3. Add navigation item in `src/components/Sidebar.tsx`

## 🔒 Security Notes

- Default credentials should be changed in production
- Data is stored in localStorage (browser-based storage)
- Google Sheets integration requires proper authentication
- Consider implementing backend authentication for production

## 📱 Responsive Design

The application is fully responsive:
- **Desktop:** Full sidebar with expanded content
- **Tablet:** Collapsible sidebar
- **Mobile:** Hidden sidebar with hamburger menu

## 🛠️ Technology Stack

| Technology | Purpose |
|------------|---------|
| React 19 | UI Framework |
| TypeScript | Type Safety |
| Tailwind CSS 4 | Styling |
| Framer Motion | Animations |
| Lucide React | Icons |
| React Router DOM | Routing |
| Vite | Build Tool |

## 📝 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For support, please open an issue in the repository.

---

**Built with ❤️ using React, TypeScript, and Tailwind CSS**
