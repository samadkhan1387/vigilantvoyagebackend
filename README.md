# Vigilant Voyage Backend API

A comprehensive Node.js/Express backend API for the Vigilant Voyage safety and emergency alert application. This system enables users to manage emergency contacts, send emergency alerts, upload safety videos, and communicate with support staff.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Database Setup](#database-setup)
- [Configuration](#configuration)
- [Running the Server](#running-the-server)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Key Features](#key-features)
- [Environment Variables](#environment-variables)
- [File Upload](#file-upload)
- [Email Configuration](#email-configuration)
- [Security Features](#security-features)
- [Support](#support)

## ✨ Features

- **User Authentication**: Secure signup, login, password reset with OTP verification
- **Emergency Contacts**: Manage up to 5 emergency contacts per user
- **Emergency Alerts**: Send emergency alerts with location data to contacts via email
- **Video Upload**: Upload and manage MP4 safety videos (50MB limit)
- **Chat Support**: Real-time chat support system with auto-replies
- **Warnings System**: Track and manage user warnings/alerts
- **Feedback System**: Collect and manage user feedback
- **Dashboard Analytics**: Comprehensive dashboard with statistics and charts
- **Email Notifications**: Automated email notifications for signup, login, and emergency alerts
- **Role-Based Access**: Admin and user roles with access control

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js 5.2.1
- **Database**: MySQL (mysql2)
- **Authentication**: bcrypt for password hashing
- **File Upload**: Multer 2.0.2
- **Email Service**: Nodemailer 7.0.11
- **CORS**: Enabled for cross-origin requests

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v14 or higher recommended)
- **MySQL** (v5.7 or higher)
- **npm** (comes with Node.js)

## 🚀 Installation

1. **Clone the repository** (or navigate to the project directory):
   ```bash
   cd vigilantvoyagebackend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up the database** (see [Database Setup](#database-setup) section)

4. **Configure environment variables** (see [Configuration](#configuration) section)

5. **Start the server**:
   ```bash
   node server.js
   ```

## 🗄 Database Setup

1. **Create the database**:
   - Open MySQL and run the SQL script:
   ```bash
   mysql -u root -p < Complete_Database_Setup.sql
   ```
   Or manually execute the SQL file in your MySQL client.

2. **Database Configuration**:
   - Update `db.js` with your MySQL credentials:
   ```javascript
   const db = mysql.createConnection({
     host: 'localhost',
     user: 'root',
     database: 'vigilant_voyage',
     password: 'your_password'
   });
   ```

3. **Database Tables**:
   - `signup` - User accounts
   - `emergency_contact` - Emergency contacts (max 5 per user)
   - `warnings` - User warnings/alerts
   - `alerts` - Emergency alert history
   - `recent_videos` - Uploaded video files
   - `feedback` - User feedback
   - `chat_messages` - Chat support messages

## ⚙️ Configuration

### Database Configuration

Edit `db.js` to match your MySQL setup:

```javascript
const db = mysql.createConnection({
  host: 'localhost',        // Your MySQL host
  user: 'root',             // Your MySQL username
  database: 'vigilant_voyage', // Database name
  password: ''              // Your MySQL password
});
```

### Server Configuration

The server runs on port **3090** by default. You can change this by:

1. Setting the `PORT` environment variable:
   ```bash
   PORT=3000 node server.js
   ```

2. Or modifying `server.js`:
   ```javascript
   const PORT = process.env.PORT || 3090;
   ```

The server automatically detects your network IP address for API access.

## 🏃 Running the Server

### Development Mode

```bash
node server.js
```

The server will start and display:
```
🌐 Server Configuration:
   IP: 192.168.1.100
   Port: 3090
   Base URL: http://192.168.1.100:3090
MySQL Connected
Server running on port 3090
```

### Production Mode

For production, consider using a process manager like PM2:

```bash
npm install -g pm2
pm2 start server.js --name vigilant-voyage-api
pm2 save
pm2 startup
```

## 📚 API Documentation

Complete API documentation is available in `Complete_API_Documentation.md`.

### Base URL
```
http://localhost:3090/api/auth
```

### Quick API Examples

**User Signup:**
```bash
POST /api/auth/signup
Content-Type: application/json

{
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone_number": "+1234567890",
  "date_of_birth": "1990-01-15",
  "role": "user"
}
```

**User Login:**
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

**Send Emergency Alert:**
```bash
POST /api/auth/emergency-alert/send
Content-Type: application/json

{
  "sno": 123,
  "alert_type": "Medical Emergency",
  "message": "I need immediate assistance",
  "location": "123 Main St, City",
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

For complete API documentation, see `Complete_API_Documentation.md` or import the Postman collection: `Vigilant Voyage APIS.postman_collection.json`

## 📁 Project Structure

```
vigilantvoyagebackend/
├── server.js                    # Main server entry point
├── db.js                        # Database connection configuration
├── package.json                 # Dependencies and scripts
├── routes/
│   └── auth.js                  # All API routes (authentication, alerts, contacts, etc.)
├── uploads/
│   └── videos/                  # Uploaded MP4 video files
├── Complete_API_Documentation.md  # Complete API documentation
├── Complete_Database_Setup.sql    # Database schema and setup
├── Vigilant Voyage APIS.postman_collection.json  # Postman collection
└── README.md                     # This file
```

## 🔑 Key Features

### 1. User Management
- Secure password hashing with bcrypt
- Role-based access (admin/user)
- Account activation/deactivation
- User profile management

### 2. Emergency Contacts
- Maximum 5 contacts per user
- Full contact information (name, phone, email)
- Easy management (add, view, delete)

### 3. Emergency Alerts
- Send alerts with location data
- Automatic email notifications
- Alert history tracking
- Status tracking (sent, failed, pending)

### 4. Video Management
- MP4 video uploads (50MB limit)
- Video metadata storage
- User-specific video galleries
- File deletion with cleanup

### 5. Chat Support
- User-to-admin messaging
- Auto-reply on first message
- Thread-based conversations
- Admin dashboard for all threads

### 6. Dashboard Analytics
- User statistics
- Alert analytics
- Growth trends
- Recent activity feed

## 🔐 Environment Variables

You can configure the following via environment variables:

- `PORT` - Server port (default: 3090)
- `PASSWORD_SALT_ROUNDS` - bcrypt salt rounds (default: 10)

Example:
```bash
PORT=3000 PASSWORD_SALT_ROUNDS=12 node server.js
```

## 📤 File Upload

### Supported Formats
- **Videos**: MP4 only
- **Maximum Size**: 50MB per file

### Upload Endpoint
```
POST /api/auth/media/upload
Content-Type: multipart/form-data

Form Data:
- sno: User ID
- media: MP4 video file
```

### File Storage
- Files are stored in `uploads/videos/`
- Files are accessible via: `http://your-server:3090/uploads/videos/filename.mp4`
- Unique filenames are generated automatically

## 📧 Email Configuration

Email functionality is configured in `routes/auth.js`:

```javascript
const emailConfig = {
  service: 'gmail',
  auth: {
    user: 'vigilantvoyage@gmail.com',
    pass: 'your_app_password'  // Gmail App Password
  }
};
```

**Note**: For Gmail, you need to:
1. Enable 2-Factor Authentication
2. Generate an App Password
3. Use the App Password (not your regular password)

### Email Features
- Welcome emails on signup
- Login alert emails
- OTP verification emails
- Emergency alert notifications

## 🔒 Security Features

- **Password Hashing**: bcrypt with configurable salt rounds
- **CORS**: Enabled for cross-origin requests
- **Input Validation**: Request body validation
- **SQL Injection Protection**: Parameterized queries
- **File Type Validation**: Only MP4 videos allowed
- **File Size Limits**: 50MB maximum
- **Account Status Check**: Inactive users cannot login
- **OTP Expiry**: 60-second validity window

## 🧪 Testing

### Using cURL

**Test User Signup:**
```bash
curl -X POST http://localhost:3090/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Test User",
    "email": "test@example.com",
    "password": "test123",
    "phone_number": "+1234567890"
  }'
```

**Test User Login:**
```bash
curl -X POST http://localhost:3090/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test123"
  }'
```

### Using Postman

Import the Postman collection: `Vigilant Voyage APIS.postman_collection.json`

## 📝 Important Notes

1. **User ID**: All APIs use `sno` as the user identifier
2. **Emergency Contacts**: Limited to 5 contacts per user
3. **File Uploads**: Only MP4 videos, 50MB maximum
4. **Email Service**: Requires Gmail App Password configuration
5. **Database**: MySQL with foreign key constraints
6. **CORS**: Enabled for all origins (configure for production)
7. **Port**: Default port 3090 (configurable via PORT env variable)

## 🐛 Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check database credentials in `db.js`
- Ensure database `vigilant_voyage` exists

### Email Not Sending
- Verify Gmail credentials
- Check App Password is correct
- Ensure 2FA is enabled on Gmail account

### File Upload Fails
- Check `uploads/videos/` directory exists
- Verify file is MP4 format
- Ensure file size is under 50MB

### Port Already in Use
- Change PORT environment variable
- Or modify port in `server.js`

## 🤝 Support

For issues, questions, or contributions:

- **Email**: vigilantvoyage@gmail.com
- **API Documentation**: See `Complete_API_Documentation.md`
- **Postman Collection**: Import `Vigilant Voyage APIS.postman_collection.json`

## 📄 License

This project is part of the Vigilant Voyage application suite.

---

**Last Updated**: 2024

**Version**: 1.0.0

