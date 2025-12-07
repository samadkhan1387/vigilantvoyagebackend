# VV APP - Complete API Documentation

## 🚀 Base Configuration
- **Base URL:** `http://localhost:3090`
- **API Prefix:** `/api/auth`
- **Content-Type:** `application/json`

---

## 📋 Table of Contents
1. [Authentication APIs](#authentication-apis)
2. [User Management APIs](#user-management-apis)
3. [Emergency Contact APIs](#emergency-contact-apis)
4. [Emergency Alert APIs](#emergency-alert-apis)
5. [Recent Videos APIs](#recent-videos-apis)
6. [Warnings APIs](#warnings-apis)
7. [Feedback APIs](#feedback-apis)
8. [Chat Support APIs](#chat-support-apis)
9. [Dashboard & Analytics APIs](#dashboard--analytics-apis)
10. [Error Handling](#error-handling)
11. [Testing Examples](#testing-examples)

---

## 🔐 Authentication APIs

### 1. User Signup
- **URL:** `POST /api/auth/signup`
- **Description:** Register a new user
- **Request Body:**
```json
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone_number": "+1234567890",
  "date_of_birth": "1990-01-15",
  "role": "user",
  "is_active": 1
}
```
- **Request Body Fields:**
  - `full_name` (required): User's full name
  - `email` (required): User's email address (must be unique)
  - `password` (required): User's password (will be hashed)
  - `phone_number` (optional): User's phone number
  - `date_of_birth` (optional): User's date of birth (YYYY-MM-DD format)
  - `role` (optional): User role - defaults to "user" if not provided. Valid values: **"admin"** or **"user"** (case-insensitive)
  - `is_active` (optional): Account active status - defaults to `1` if not provided. Valid values: **1** (active) or **0** (inactive). Accepts: `1`, `0`, `true`, `false`, `"1"`, `"0"`
- **Response (201):**
```json
{
  "message": "User registered successfully",
  "userId": 123
}
```
- **Error Response (400):** If invalid role is provided
```json
{
  "error": "Invalid role. Role must be either \"admin\" or \"user\""
}
```

### 2. User Login
- **URL:** `POST /api/auth/login`
- **Description:** Authenticate user login. Only active users can login.
- **Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```
- **Response (200):**
```json
{
  "message": "Login successful",
  "user": {
    "sno": 123,
    "full_name": "John Doe",
    "email": "john@example.com",
    "phone_number": "+1234567890",
    "date_of_birth": "1990-01-15",
    "role": "user",
    "is_active": 1,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```
- **Error Response (403):** If account is inactive
```json
{
  "error": "User is Inactive contact admin"
}
```

### 3. Request OTP
- **URL:** `POST /api/auth/request-otp`
- **Description:** Send OTP for password reset
- **Request Body:**
```json
{
  "email": "john@example.com"
}
```
- **Response (200):**
```json
{
  "message": "OTP sent successfully"
}
```

### 4. Verify OTP
- **URL:** `POST /api/auth/verify-otp`
- **Description:** Verify OTP for password reset
- **Request Body:**
```json
{
  "email": "john@example.com",
  "otp": "123456"
}
```
- **Response (200):**
```json
{
  "message": "OTP verified successfully"
}
```

### 5. Reset Password
- **URL:** `POST /api/auth/reset-password`
- **Description:** Reset user password after OTP verification
- **Request Body:**
```json
{
  "email": "john@example.com",
  "new_password": "newpassword123"
}
```
- **Response (200):**
```json
{
  "message": "Password reset successfully"
}
```

---

## 👤 User Management APIs

### 1. Get All Users (Admin)
- **URL:** `GET /api/auth/allusers`
- **Description:** Get all registered users
- **Response (200):**
```json
{
  "users": [
    {
      "sno": 123,
      "full_name": "John Doe",
      "email": "john@example.com",
      "phone_number": "+1234567890",
      "date_of_birth": "1990-01-15",
      "created_at": "2024-01-15T10:30:00.000Z",
      "updated_at": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### 2. Get User Details
- **URL:** `GET /api/auth/user/:sno`
- **Description:** Get specific user details
- **Example:** `GET /api/auth/user/123`
- **Response (200):**
```json
{
  "user": {
    "sno": 123,
    "full_name": "John Doe",
    "email": "john@example.com",
    "phone_number": "+1234567890",
    "date_of_birth": "1990-01-15"
  }
}
```

### 3. Update User Details
- **URL:** `PUT /api/auth/update-user`
- **Description:** Update user information
- **Request Body:**
```json
{
  "sno": 123,
  "full_name": "John Smith",
  "email": "johnsmith@example.com",
  "phone_number": "+0987654321",
  "date_of_birth": "1990-01-15"
}
```
- **Response (200):**
```json
{
  "message": "User details updated successfully"
}
```

### 4. Delete User
- **URL:** `DELETE /api/auth/user/:sno`
- **Description:** Delete a user account
- **Example:** `DELETE /api/auth/user/123`
- **Response (200):**
```json
{
  "message": "User deleted successfully"
}
```

---

## 📞 Emergency Contact APIs

### 1. Save Emergency Contact
- **URL:** `POST /api/auth/emergency-contact/save`
- **Description:** Add new emergency contact (max 5 per user)
- **Request Body:**
```json
{
  "sno": 123,
  "savedcontactname": "Jane Doe",
  "phone_number": "+1234567890",
  "email": "jane@example.com"
}
```
- **Response (201):**
```json
{
  "message": "Emergency contact saved successfully",
  "contactId": 1,
  "totalContacts": 1,
  "contact": {
    "id": 1,
    "sno": 123,
    "savedcontactname": "Jane Doe",
    "phone_number": "+1234567890",
    "email": "jane@example.com"
  }
}
```

### 2. Get User's Emergency Contacts
- **URL:** `GET /api/auth/emergency-contact/user/:sno`
- **Description:** Get all emergency contacts for a user
- **Example:** `GET /api/auth/emergency-contact/user/123`
- **Response (200):**
```json
{
  "contacts": [
    {
      "id": 1,
      "sno": 123,
      "savedcontactname": "Jane Doe",
      "phone_number": "+1234567890",
        "email": "jane@example.com",
      "created_at": "2024-01-15T10:30:00.000Z",
      "updated_at": "2024-01-15T10:30:00.000Z"
    }
  ],
  "totalContacts": 1,
  "remainingSlots": 4
}
```

### 3. Get All Emergency Contacts (Admin)
- **URL:** `GET /api/auth/emergency-contact/all`
- **Description:** Get all emergency contacts from all users
- **Response (200):**
```json
{
  "contacts": [
    {
      "id": 1,
      "sno": 123,
      "savedcontactname": "Jane Doe",
      "phone_number": "+1234567890",
      "email": "jane@example.com",
      "created_at": "2024-01-15T10:30:00.000Z",
      "updated_at": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### 4. Delete Emergency Contact
- **URL:** `DELETE /api/auth/emergency-contact/delete/:id`
- **Description:** Delete a specific emergency contact
- **Example:** `DELETE /api/auth/emergency-contact/delete/1`
- **Response (200):**
```json
{
  "message": "Emergency contact deleted successfully"
}
```

---

## 🚨 Emergency Alert APIs

### 1. Send Emergency Alert
- **URL:** `POST /api/auth/emergency-alert/send`
- **Description:** Send emergency alert email that goes to the user and every emergency contact email on file
- **Request Body:**
```json
{
  "sno": 123,
  "alert_type": "Medical Emergency",
  "message": "I need immediate medical assistance. Please help!",
  "location": "123 Main Street, City, State",
  "latitude": 40.7128,
  "longitude": -74.0060
}
```
- **Response (200):**
```json
{
  "message": "Emergency alert email sent successfully",
  "alertId": 123,
  "user": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890"
  },
  "alertDetails": {
    "type": "Medical Emergency",
    "message": "I need immediate medical assistance. Please help!",
    "location": "123 Main Street, City, State",
    "timestamp": "2024-01-15T10:30:00.000Z"
  },
  "emailResults": {
    "emailSent": true,
    "messageId": "abc123@mail.gmail.com",
    "totalContacts": 3,
    "contacts": [
      {
        "name": "Jane Doe",
        "phone": "+1234567891",
        "email": "jane@example.com"
      },
      {
        "name": "Bob Smith",
        "phone": "+1234567892",
        "email": "bob@example.com"
      }
    ],
    "instructions": "Email is sent to you and all emergency contact emails listed above."
  }
}
```

### 2. Get Emergency Alert History
- **URL:** `GET /api/auth/emergency-alert/history/:sno`
- **Description:** Get emergency alert history for a specific user
- **Example:** `GET /api/auth/emergency-alert/history/123`
- **Response (200):**
```json
{
  "message": "Emergency alert history retrieved successfully",
  "totalAlerts": 2,
  "alerts": [
    {
      "id": 123,
      "alertType": "Medical Emergency",
      "message": "I need immediate medical assistance. Please help!",
      "location": "123 Main Street, City, State",
      "coordinates": {
        "latitude": 40.7128,
        "longitude": -74.0060
      },
      "status": "sent",
      "emailSent": true,
      "emailMessageId": "abc123@mail.gmail.com",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:05.000Z",
      "user": {
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "+1234567890"
      }
    }
  ]
}
```

### 3. Get All Emergency Alerts (Admin)
- **URL:** `GET /api/auth/emergency-alert/all`
- **Description:** Get all emergency alerts from all users (admin view)
- **Response (200):**
```json
{
  "message": "All emergency alerts retrieved successfully",
  "totalAlerts": 5,
  "alerts": [
    {
      "id": 123,
      "userId": 1,
      "alertType": "Medical Emergency",
      "message": "I need immediate medical assistance. Please help!",
      "location": "123 Main Street, City, State",
      "coordinates": {
        "latitude": 40.7128,
        "longitude": -74.0060
      },
      "status": "sent",
      "emailSent": true,
      "emailMessageId": "abc123@mail.gmail.com",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:05.000Z",
      "user": {
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "+1234567890"
      }
    }
  ]
}
```

### 4. Get Alert Statistics
- **URL:** `GET /api/auth/emergency-alert/stats/:sno`
- **Description:** Get statistics about emergency alerts for a specific user
- **Example:** `GET /api/auth/emergency-alert/stats/123`
- **Response (200):**
```json
{
  "message": "Alert statistics retrieved successfully",
  "statistics": {
    "total_alerts": 5,
    "sent_alerts": 4,
    "failed_alerts": 1,
    "pending_alerts": 0,
    "emails_sent": 4,
    "unique_alert_types": 3
  },
  "recentAlerts": [
    {
      "alert_type": "Medical Emergency",
      "created_at": "2024-01-15T10:30:00.000Z"
    },
    {
      "alert_type": "Safety Alert",
      "created_at": "2024-01-14T15:20:00.000Z"
    }
  ]
}
```

### 5. Delete Emergency Alert (Admin)
- **URL:** `DELETE /api/auth/emergency-alert/:id`
- **Description:** Permanently delete a specific emergency alert entry (admin-only action)
- **Example:** `DELETE /api/auth/emergency-alert/25`
- **Response (200):**
```json
{
  "message": "Emergency alert deleted successfully"
}
```

---

## 🎥 Recent Videos APIs

> **📝 Note:** All file URLs are generated as relative paths. To access the files, prepend your server's base URL (e.g., `http://your-server-ip:3090` + fileUrl).

### 1. Upload Video
- **URL:** `POST /api/auth/media/upload`
- **Description:** Upload an MP4 video file for a user
- **Content-Type:** `multipart/form-data`
- **Request Body (Form Data):**
  - `sno` (required): User ID from signup table
  - `media` (required): MP4 video file
- **File Limits:** 50MB maximum, MP4 format only
- **Response (201):**
```json
{
  "message": "MP4 video uploaded successfully",
  "fileId": 123,
  "fileData": {
    "id": 123,
    "sno": 1,
    "fileName": "media-1697123456789-123456789.mp4",
    "originalName": "photo.jpg",
    "fileSize": 1024000,
    "mimeType": "image/jpeg",
    "filePath": "uploads/images/media-1697123456789-123456789.jpg",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### 2. Get User's MP4 Videos
- **URL:** `GET /api/auth/media/user/:sno`
- **Description:** Get all MP4 videos for a specific user
- **Example:** `GET /api/auth/media/user/1`
- **Response (200):**
```json
{
  "message": "Media files retrieved successfully",
  "totalFiles": 3,
  "media": [
    {
      "id": 123,
      "sno": 1,
      "fileName": "media-1697123456789-123456789.mp4",
      "originalName": "photo.jpg",
      "fileSize": 1024000,
      "mimeType": "image/jpeg",
      "fileUrl": "/uploads/videos/media-1697123456789-123456789.mp4",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z",
      "user": {
        "name": "John Doe",
        "email": "john@example.com"
      }
    },
    {
      "id": 124,
      "sno": 1,
      "fileName": "media-1697123456790-987654321.mp4",
      "originalName": "video.mp4",
      "fileSize": 5242880,
      "mimeType": "video/mp4",
      "fileUrl": "/uploads/videos/media-1697123456790-987654321.mp4",
      "createdAt": "2024-01-15T10:35:00.000Z",
      "updatedAt": "2024-01-15T10:35:00.000Z",
      "user": {
        "name": "John Doe",
        "email": "john@example.com"
      }
    }
  ]
}
```

### 3. Get All MP4 Videos (Admin)
- **URL:** `GET /api/auth/media/all`
- **Description:** Get all MP4 videos from all users (admin view)
- **Response (200):**
```json
{
  "message": "All media files retrieved successfully",
  "totalFiles": 15,
  "media": [
    {
      "id": 123,
      "sno": 1,
      "fileName": "media-1697123456789-123456789.mp4",
      "originalName": "photo.jpg",
      "fileSize": 1024000,
      "mimeType": "image/jpeg",
      "fileUrl": "/uploads/videos/media-1697123456789-123456789.mp4",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z",
      "user": {
        "name": "John Doe",
        "email": "john@example.com"
      }
    }
  ]
}
```

### 4. Get MP4 Video Statistics
- **URL:** `GET /api/auth/media/stats/:sno`
- **Description:** Get statistics about MP4 videos for a specific user
- **Example:** `GET /api/auth/media/stats/1`
- **Response (200):**
```json
{
  "message": "Video statistics retrieved successfully",
  "statistics": {
    "total_videos": 5,
    "total_size": 10485760,
    "last_upload": "2024-01-15T10:35:00.000Z"
  },
  "recentFiles": [
    {
      "file_name": "media-1697123456790-987654321.mp4",
      "created_at": "2024-01-15T10:35:00.000Z"
    },
    {
      "file_name": "media-1697123456789-123456789.mp4",
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### 5. Delete MP4 Video File
- **URL:** `DELETE /api/auth/media/delete/:id`
- **Description:** Delete a specific MP4 video file (both database record and physical file)
- **Example:** `DELETE /api/auth/media/delete/123`
- **Response (200):**
```json
{
  "message": "File deleted successfully"
}
```
- **Error Response (404):** If file not found
```json
{
  "error": "File not found"
}
```

---

## ⚠️ Warnings APIs

### 1. Create Warning
- **URL:** `POST /api/auth/warnings`
- **Description:** Create a new warning/alert
- **Request Body:**
```json
{
  "sno": 123,
  "alert_type": "Emergency Alert"
}
```
- **Response (201):**
```json
{
  "message": "Warning created successfully",
  "warningId": 1,
  "sno": 123,
  "alert_type": "Emergency Alert"
}
```

### 2. Get User's Warnings
- **URL:** `GET /api/auth/warnings/user/:sno`
- **Description:** Get all warnings for a specific user
- **Example:** `GET /api/auth/warnings/user/123`
- **Response (200):**
```json
{
  "warnings": [
    {
      "id": 1,
      "sno": 123,
      "alert_type": "Emergency Alert",
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ],
  "totalWarnings": 1
}
```

### 3. Get All Warnings (Admin)
- **URL:** `GET /api/auth/warnings`
- **Description:** Get all warnings from all users
- **Response (200):**
```json
{
  "warnings": [
    {
      "id": 1,
      "sno": 123,
      "alert_type": "Emergency Alert",
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ],
  "totalWarnings": 1
}
```

### 4. Delete Warning
- **URL:** `DELETE /api/auth/warnings/:id`
- **Description:** Delete a specific warning
- **Example:** `DELETE /api/auth/warnings/1`
- **Response (200):**
```json
{
  "message": "Warning deleted successfully"
}
```

---

## 💬 Feedback APIs

### 1. Submit Feedback
- **URL:** `POST /api/auth/feedback`
- **Description:** Submit user feedback
- **Request Body:**
```json
{
  "sno": 123,
  "name": "John Doe",
  "email": "john@example.com",
  "feedback": "Great app! Very helpful."
}
```
- **Response (200):**
```json
{
  "message": "Feedback submitted successfully",
  "feedbackId": 1
}
```

### 2. Get All Feedbacks (Admin)
- **URL:** `GET /api/auth/allfeedback`
- **Description:** Get all submitted feedbacks
- **Response (200):**
```json
{
  "feedbacks": [
    {
      "id": 1,
      "sno": 123,
      "name": "John Doe",
      "email": "john@example.com",
      "feedback": "Great app! Very helpful.",
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

---

## 💭 Chat Support APIs

> Each chat thread is tied to a specific user (`user_sno`). Admins can participate in any user thread, and the first user message automatically triggers an acknowledgement reply from the default admin (if one exists).

### 1. Send Chat Message
- **URL:** `POST /api/auth/chat/send`
- **Description:** Send a chat message as a user or admin. When a user sends their first ever message, the system auto-sends a canned admin reply.
- **Request Body (User sending):**
```json
{
  "sender_sno": 5,
  "message": "Hi team, I need help with my alert settings."
}
```
- **Request Body (Admin sending):**
```json
{
  "sender_sno": 1,
  "user_sno": 5,
  "message": "Hello! I can help with your alert settings."
}
```
- **Response (200):**
```json
{
  "message": "Chat message sent successfully",
  "data": {
    "id": 42,
    "user_sno": 5,
    "admin_sno": 1,
    "sender_role": "user",
    "message": "Hi team, I need help with my alert settings.",
    "is_auto_reply": 0,
    "created_at": "2024-02-15T12:00:00.000Z"
  },
  "autoReply": {
    "id": 43,
    "user_sno": 5,
    "admin_sno": 1,
    "sender_role": "admin",
    "message": "Hello! Thanks for reaching out to Vigilant Voyage. An admin will get back to you shortly.",
    "is_auto_reply": 1,
    "created_at": "2024-02-15T12:00:01.000Z"
  }
}
```

### 2. Get Chat Messages
- **URL:** `GET /api/auth/chat/messages/:sno`
- **Description:** Retrieve the entire conversation between a user and the admin team.
- **Example:** `GET /api/auth/chat/messages/5`
- **Response (200):**
```json
{
  "message": "Chat messages retrieved successfully",
  "totalMessages": 3,
  "messages": [
    {
      "id": 42,
      "user_sno": 5,
      "admin_sno": 1,
      "sender_role": "user",
      "message": "Hi team, I need help with my alert settings.",
      "is_auto_reply": 0,
      "created_at": "2024-02-15T12:00:00.000Z"
    },
    {
      "id": 43,
      "user_sno": 5,
      "admin_sno": 1,
      "sender_role": "admin",
      "message": "Hello! Thanks for reaching out to Vigilant Voyage. An admin will get back to you shortly.",
      "is_auto_reply": 1,
      "created_at": "2024-02-15T12:00:01.000Z"
    }
  ]
}
```

### 3. Get Chat Threads (Admin)
- **URL:** `GET /api/auth/chat/threads`
- **Description:** List all chat threads (one per user) with last activity timestamp and message counts.
- **Response (200):**
```json
{
  "message": "Chat threads retrieved successfully",
  "threads": [
    {
      "user_sno": 5,
      "full_name": "John Doe",
      "email": "john@example.com",
      "last_message_at": "2024-02-15T12:05:30.000Z",
      "user_messages": 2,
      "admin_messages": 3
    }
  ]
}
```

---

## 📊 Dashboard & Analytics APIs

### 1. Dashboard Overview
- **URL:** `GET /api/auth/dashboard/overview`
- **Description:** Returns a consolidated payload for the admin dashboard including totals, chart-friendly series, and the most recent entities across the platform.
- **Response (200):**
```json
{
  "message": "Dashboard overview fetched successfully",
  "summary": {
    "totalUsers": 2500,
    "totalAlerts": 180,
    "totalWarnings": 22,
    "totalEmergencyContacts": 540,
    "totalEmergencyVideos": 67,
    "totalFeedbacks": 45
  },
  "charts": {
    "alertsByType": [
      { "label": "Medical Emergency", "value": 90 },
      { "label": "Safety Alert", "value": 60 }
    ],
    "alertsByStatus": [
      { "label": "sent", "value": 150 },
      { "label": "failed", "value": 5 }
    ],
    "warningsByType": [
      { "label": "Emergency Alert", "value": 12 }
    ],
    "userGrowth": [
      { "label": "2024-01", "value": 25 },
      { "label": "2024-02", "value": 42 }
    ],
    "alertsByMonth": [
      { "label": "2024-01", "value": 40 },
      { "label": "2024-02", "value": 55 }
    ],
    "feedbackTrend": [
      { "label": "2024-01", "value": 10 },
      { "label": "2024-02", "value": 12 }
    ],
    "contactsLeaderboard": [
      { "label": "John Doe", "value": 5 },
      { "label": "Jane Smith", "value": 4 }
    ]
  },
  "recent": {
    "users": [
      { "sno": 301, "name": "Alice", "email": "alice@example.com", "createdAt": "2024-02-04T10:00:00.000Z" }
    ],
    "alerts": [
      { "id": 501, "userId": 4, "type": "Medical Emergency", "status": "sent", "createdAt": "2024-02-04T09:15:00.000Z" }
    ],
    "feedbacks": [
      { "id": 91, "name": "Bob", "email": "bob@example.com", "comment": "Great!", "createdAt": "2024-02-03T14:25:00.000Z" }
    ],
    "videos": [
      { "id": 66, "userId": 5, "name": "dashcam.mp4", "fileUrl": "/uploads/videos/dashcam.mp4", "createdAt": "2024-02-02T08:00:00.000Z" }
    ]
  }
}
```

---

## ❌ Error Handling

### Common Error Responses

#### 400 - Bad Request
```json
{
  "error": "Required field is missing"
}
```

#### 401 - Unauthorized
```json
{
  "error": "Invalid credentials"
}
```

#### 404 - Not Found
```json
{
  "error": "User not found"
}
```

#### 500 - Internal Server Error
```json
{
  "error": "Internal server error"
}
```

### HTTP Status Codes
- **200** - OK (Success)
- **201** - Created (Resource created successfully)
- **400** - Bad Request (Invalid input)
- **401** - Unauthorized (Invalid credentials)
- **404** - Not Found (Resource not found)
- **500** - Internal Server Error (Server error)

---

## 🧪 Testing Examples

### Using cURL

#### User Signup
```bash
curl -X POST http://localhost:3090/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "phone_number": "+1234567890",
    "date_of_birth": "1990-01-15"
  }'
```

#### User Login
```bash
curl -X POST http://localhost:3090/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

#### Save Emergency Contact
```bash
curl -X POST http://localhost:3090/api/auth/emergency-contact/save \
  -H "Content-Type: application/json" \
  -d '{
    "sno": 123,
    "savedcontactname": "Jane Doe",
    "phone_number": "+1234567890",
    "email": "jane@example.com"
  }'
```

#### Get User's Emergency Contacts
```bash
curl -X GET http://localhost:3090/api/auth/emergency-contact/user/123
```

#### Create Warning
```bash
curl -X POST http://localhost:3090/api/auth/warnings \
  -H "Content-Type: application/json" \
  -d '{
    "sno": 123,
    "alert_type": "Emergency Alert"
  }'
```

#### Get User's Warnings
```bash
curl -X GET http://localhost:3090/api/auth/warnings/user/123
```

#### Send Emergency Alert
```bash
curl -X POST http://localhost:3090/api/auth/emergency-alert/send \
  -H "Content-Type: application/json" \
  -d '{
    "sno": 123,
    "alert_type": "Medical Emergency",
    "message": "I need immediate medical assistance. Please help!",
    "location": "123 Main Street, City, State",
    "latitude": 40.7128,
    "longitude": -74.0060
  }'
```

#### Get Emergency Alert History
```bash
curl -X GET http://localhost:3090/api/auth/emergency-alert/history/123
```

#### Get Alert Statistics
```bash
curl -X GET http://localhost:3090/api/auth/emergency-alert/stats/123
```

#### Upload Image or Video
```bash
curl -X POST http://localhost:3090/api/auth/media/upload \
  -F "sno=1" \
  -F "media=@/path/to/your/image.jpg"
```

#### Get User's Media Files
```bash
curl -X GET http://localhost:3090/api/auth/media/user/1
```

#### Get Media Statistics
```bash
curl -X GET http://localhost:3090/api/auth/media/stats/1
```

#### Delete Media File
```bash
curl -X DELETE http://localhost:3090/api/auth/media/delete/123
```

---

## 📝 Important Notes

1. **User ID (sno):** All APIs use `sno` as the user identifier
2. **Emergency Contacts:** Limited to 5 contacts per user
3. **Emergency Alerts:** Saves to `alerts` table and sends email to user
4. **Email Strategy:** User receives email with emergency contact list to forward
5. **Alert Status:** Tracks 'sent', 'failed', or 'pending' status
6. **Media Files:** MP4 videos stored in uploads/videos/ folder
7. **File Limits:** Maximum 50MB per file, only MP4 format allowed
8. **File URLs:** Relative paths (e.g., `/uploads/videos/filename`) - prepend server base URL to access
9. **OTP Expiry:** OTP is valid for 60 seconds
10. **Timestamps:** All timestamps are in ISO 8601 format
11. **Phone Numbers:** Should include country code (e.g., +1234567890)
12. **Alert Types:** Can be any string describing the warning type
13. **CORS:** Enabled for all origins
14. **Database:** MySQL with `vigilant_voyage` database

---

## 🔧 Server Configuration

- **Port:** 3090 (configurable via PORT environment variable)
- **IP:** Auto-detected from network interfaces
- **Database:** MySQL
- **Database Name:** vigilant_voyage
- **Email Service:** Gmail (nodemailer)
- **File Upload:** Multer (50MB limit, MP4 videos only)
- **File Storage:** Local folder (uploads/videos/)
- **URL Generation:** Relative paths (prepend server base URL to access)
- **Password Hashing:** bcrypt (if implemented)

---

*Last Updated: January 2024*
