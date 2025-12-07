// routes/auth.js
const express = require('express');
const db = require('../db');
const router = express.Router();
const nodemailer = require('nodemailer');
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const PASSWORD_SALT_ROUNDS = parseInt(process.env.PASSWORD_SALT_ROUNDS, 10) || 10;
const runQuery = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) {
        return reject(err);
      }
      resolve(results);
    });
  });
  
const CHAT_AUTO_REPLY_MESSAGE = 'Hello! Thanks for reaching out to Vigilant Voyage. An admin will get back to you shortly.';
const pad2 = (value) => value.toString().padStart(2, '0');
const formatTimestamp = (input) => {
  if (!input) return null;
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
};
const normalizeChatMessage = (row = {}) => ({
  ...row,
  created_at: formatTimestamp(row.created_at)
});

async function getActiveAdminUser() {
  const admins = await runQuery(
    `SELECT sno FROM signup WHERE role = 'admin' AND is_active = 1 ORDER BY sno ASC LIMIT 1`
  );
  return admins.length ? admins[0] : null;
}

// Server Configuration - Auto-detect IP and port
const os = require('os');

function getServerIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const interface of interfaces[name]) {
      if (interface.family === 'IPv4' && !interface.internal) {
        return interface.address;
      }
    }
  }
  return 'localhost'; // fallback
}

const SERVER_IP = getServerIP();
const SERVER_PORT = process.env.PORT || '3090';
const BASE_URL = `http://${SERVER_IP}:${SERVER_PORT}`;

// Log server configuration
console.log(`🌐 Server Configuration:`);
console.log(`   IP: ${SERVER_IP}`);
console.log(`   Port: ${SERVER_PORT}`);
console.log(`   Base URL: ${BASE_URL}`);
// Email configuration - Set to null to disable email
const emailConfig = {
  service: 'gmail',
  auth: {
    user: 'vigilantvoyage@gmail.com',
    pass: 'your app password'
  }
};

// Create transporter only if email is configured
const transporter = emailConfig ? nodemailer.createTransport(emailConfig) : null;

const buildBrandEmailTemplate = ({
  title = 'Vigilant Voyage',
  subtitle = '',
  greeting = '',
  bodyLines = [],
  infoItems = [],
  footerNote = 'Stay vigilant,<br/><strong>The Vigilant Voyage Team</strong>'
}) => {
  const infoHTML = infoItems.length
    ? `
      <div class="info-card">
        ${infoItems
          .map(
            (item) => `
              <p>
                <strong>${item.label}:</strong>
                ${
                  item.link
                    ? `<a href="${item.link}" style="color:#01c030;text-decoration:none;">${item.value}</a>`
                    : item.value
                }
              </p>`
          )
          .join('')}
      </div>
    `
    : '';

  const bodyHTML = bodyLines.map((line) => `<p>${line}</p>`).join('');

  return `
    <html>
      <head>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f6fb; margin: 0; padding: 0; }
          .container { max-width: 620px; margin: 32px auto; background: #ffffff; border-radius: 16px; box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08); overflow: hidden; }
          .header { background-color: #01c030; background-image: linear-gradient(135deg, #01c030, #02a828); color: #fff; text-align: center; padding: 48px 24px; }
          .header h1 { margin: 0; font-size: 30px; letter-spacing: 0.5px; }
          .header p { margin: 12px 0 0; font-size: 16px; opacity: 0.9; }
          .content { padding: 36px; color: #2d3748; line-height: 1.7; }
          .content h2 { margin-top: 0; color: #01c030; font-size: 22px; }
          .info-card { background: #f6fffb; border-left: 5px solid #01c030; padding: 20px; border-radius: 10px; margin: 28px 0; }
          .info-card p { margin: 8px 0; font-size: 15px; }
          .footer { text-align: center; padding: 24px; font-size: 13px; color: #94a3b8; background: #f8fafc; }
          a { color: #01c030; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${title}</h1>
            ${subtitle ? `<p>${subtitle}</p>` : ''}
          </div>
          <div class="content">
            ${greeting ? `<p>${greeting}</p>` : ''}
            ${bodyHTML}
            ${infoHTML}
            <p>${footerNote}</p>
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} Vigilant Voyage. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;
};

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Only allow MP4 videos
    if (file.mimetype === 'video/mp4' || file.originalname.toLowerCase().endsWith('.mp4')) {
      cb(null, 'uploads/videos/');
    } else {
      cb(new Error('Invalid file type. Only MP4 videos are allowed.'));
    }
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + extension);
  }
});

// File filter to allow only MP4 videos
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'video/mp4' || file.originalname.toLowerCase().endsWith('.mp4')) {
    cb(null, true);
  } else {
    cb(new Error('Only MP4 videos are allowed!'), false);
  }
};

// Multer upload configuration
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Signup API
router.post('/signup', (req, res) => {
  const { full_name, email, password, phone_number, date_of_birth, role, is_active } = req.body;
  
  // Validate and normalize role: only 'admin' or 'user' allowed
  let userRole = 'user'; // default
  if (role) {
    const normalizedRole = role.toLowerCase().trim();
    if (normalizedRole === 'admin' || normalizedRole === 'user') {
      userRole = normalizedRole;
    } else {
      return res.status(400).json({ error: 'Invalid role. Role must be either "admin" or "user"' });
    }
  }
  
  // Convert is_active to 0 or 1: default is 1 (active)
  const userIsActive = is_active !== undefined ? (is_active === true || is_active === 1 || is_active === '1' ? 1 : 0) : 1;
  
  const sql = `INSERT INTO signup (full_name, email, password, phone_number, date_of_birth, role, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`;

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  bcrypt.hash(password, PASSWORD_SALT_ROUNDS, (hashErr, hashedPassword) => {
    if (hashErr) {
      console.error('Failed to hash password:', hashErr);
      return res.status(500).json({ error: 'Could not process password' });
    }

    db.query(sql, [full_name, email, hashedPassword, phone_number, date_of_birth, userRole, userIsActive], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      const userId = result.insertId;
      const signupHtml = buildBrandEmailTemplate({
        title: 'Welcome aboard!',
        subtitle: 'Registration successful 🎉',
        greeting: `Hi ${full_name || 'Explorer'},`,
        bodyLines: [
          `We're thrilled to have you as part of <strong>Vigilant Voyage</strong>, your trusted companion for awareness and safety.`,
          `Manage emergency contacts, share alerts, and keep your loved ones informed wherever you go.`,
          `If you didn’t create this account, please contact our support crew immediately.`
        ],
        infoItems: [
          { label: 'Registered Email', value: email, link: `mailto:${email}` },
          { label: 'Registered Phone', value: phone_number || 'Not provided' },
        ],
        footerNote: 'Stay safe,<br/><strong>The Vigilant Voyage Crew</strong>'
      });

      const mailOptions = {
        from: 'vigilantvoyage@gmail.com',
        to: email,
        subject: 'Welcome to Vigilant Voyage! 🎉',
        html: signupHtml
      };

      if (transporter) {
        transporter.sendMail(mailOptions, (mailErr) => {
          if (mailErr) {
            console.error('Failed to send signup email:', mailErr.message);
          }
        });
      }

      res.json({ message: 'User registered successfully', userId });
    });
  });
});


// Get All Signup Users API
router.get('/allusers', (req, res) => {
   const sql = `
    SELECT sno, full_name, email, phone_number, date_of_birth, role, is_active, created_at, updated_at 
    FROM signup 
    ORDER BY sno DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    res.json({ users: results });
  });
});


// Delete User API
router.delete('/user/:sno', (req, res) => {
  const sno = req.params.sno;
  const sql = 'DELETE FROM signup WHERE sno = ?';

  db.query(sql, [sno], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ message: 'User deleted successfully' });
  });
});

// login 
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const sql = `SELECT sno, full_name, email, phone_number, date_of_birth, role, is_active, created_at, password 
               FROM signup WHERE email = ?`;

  db.query(sql, [email.trim()], (err, results) => {
    if (err) return res.status(500).json({ error: "Internal server error" });
    if (results.length === 0) return res.status(401).json({ error: "Invalid credentials" });

    const user = results[0];

    // Check if account is active (must be 1, not 0)
    if (user.is_active === 0 || user.is_active === false) {
      return res.status(403).json({ error: "User is Inactive contact admin" });
    }

    bcrypt.compare(password.trim(), user.password, (compareErr, isMatch) => {
      if (compareErr) {
        console.error('Failed to compare password:', compareErr);
        return res.status(500).json({ error: "Internal server error" });
      }

      if (!isMatch) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      delete user.password;

      if (transporter) {
        const loginTime = new Date();
        const formattedTime = loginTime.toLocaleString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });

        const loginHtml = buildBrandEmailTemplate({
          title: 'Login alert',
          subtitle: 'Your account was just accessed',
          greeting: `Hi ${user.full_name},`,
          bodyLines: [
            'This is a friendly confirmation that your Vigilant Voyage account was accessed.',
            'If this was you, no further action is required. If you didn’t log in, please reset your password immediately or contact support.'
          ],
          infoItems: [
            { label: 'Accessed On', value: formattedTime },
            { label: 'Email', value: user.email, link: `mailto:${user.email}` },
            { label: 'User ID', value: user.sno }
          ]
        });

        const loginMail = {
          from: 'vigilantvoyage@gmail.com',
          to: user.email,
          subject: 'Login Alert - Vigilant Voyage',
          html: loginHtml
        };

        transporter.sendMail(loginMail, (mailErr) => {
          if (mailErr) {
            console.error('Failed to send login email:', mailErr.message);
          }
        });
      }

      res.json({ message: "Login successful", user });
    });
  });
});


// Request OTP API
router.post('/request-otp', (req, res) => {
    const { email } = req.body;
    const userQuery = `SELECT full_name FROM signup WHERE email = ?`;
    
    db.query(userQuery, [email], (err, userResults) => {
      if (err) return res.status(500).json({ error: err.message });
      if (userResults.length === 0) return res.status(404).json({ error: 'User not found' });
      
      const full_name = userResults[0].full_name;
      const otp = Math.floor(100000 + Math.random() * 900000);
      const sql = `UPDATE signup SET otp = ?, otp_expiry = DATE_ADD(NOW(), INTERVAL 60 SECOND) WHERE email = ?`;  
      
      db.query(sql, [otp, email], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        
        const mailOptions = {
          from: 'vigilantvoyage@gmail.com',
          to: email,
          subject: 'Vigilant Voyage - OTP Verification',
          text: `Dear ${full_name},\n\nYour OTP for Vigilant Voyage App is ${otp}. This OTP is valid for 60 seconds.\n\nIf you did not request this, please ignore this email.\n\nBest Regards,\nVigilant Voyage Team`
        };
        
        transporter.sendMail(mailOptions, (error, info) => {
          if (error) return res.status(500).json({ error: 'Failed to send OTP email' });
          res.json({ message: 'OTP sent successfully' });
        });
      });
    });
  });
  

// Verify OTP API
router.post('/verify-otp', (req, res) => {
  const { email, otp } = req.body;
  const sql = `SELECT * FROM signup WHERE email = ? AND otp = ? AND otp_expiry > NOW()`;
  db.query(sql, [email, otp], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(400).json({ error: 'Invalid or expired OTP' });
    res.json({ message: 'OTP verified successfully' });
  });
});

// Reset Password API
router.post('/reset-password', (req, res) => {
  const { email, new_password } = req.body;
  const sql = `UPDATE signup SET password = ?, otp = NULL, otp_expiry = NULL WHERE email = ?`;
  
  if (!new_password) {
    return res.status(400).json({ error: 'New password is required' });
  }

  bcrypt.hash(new_password, PASSWORD_SALT_ROUNDS, (hashErr, hashedPassword) => {
    if (hashErr) {
      console.error('Failed to hash new password:', hashErr);
      return res.status(500).json({ error: 'Could not process password' });
    }

    db.query(sql, [hashedPassword, email], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Password reset successfully' });
    });
  });
});


// Update User Details API
router.put('/update-user', (req, res) => {
  const { sno, full_name, email, phone_number, date_of_birth, role, is_active } = req.body;

  if (!sno) {
    return res.status(400).json({ error: 'User ID is required' });
  }

  const updates = [];
  const values = [];

  if (full_name) {
    updates.push("full_name = ?");
    values.push(full_name);
  }
  if (email) {
    updates.push("email = ?");
    values.push(email);
  }
  if (phone_number) {
    updates.push("phone_number = ?");
    values.push(phone_number);
  }
  if (date_of_birth) {
    updates.push("date_of_birth = ?");
    values.push(date_of_birth);
  }
  if (role !== undefined) {
    // Validate role: only 'admin' or 'user' allowed
    const normalizedRole = role.toLowerCase().trim();
    if (normalizedRole !== 'admin' && normalizedRole !== 'user') {
      return res.status(400).json({ error: 'Invalid role. Role must be either "admin" or "user"' });
    }
    updates.push("role = ?");
    values.push(normalizedRole);
  }
  if (is_active !== undefined) {
    // Convert is_active to 0 or 1
    const activeValue = (is_active === true || is_active === 1 || is_active === '1') ? 1 : 0;
    updates.push("is_active = ?");
    values.push(activeValue);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  values.push(sno);
  const sql = `UPDATE signup SET ${updates.join(", ")} WHERE sno = ?`;

  db.query(sql, values, (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ message: 'User details updated successfully' });
  });
});


// Get User Details API
router.get('/user/:sno', (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID is required' });
  }

  const sql = `SELECT sno, full_name, email, phone_number, DATE_FORMAT(date_of_birth, '%Y-%m-%d') as date_of_birth, role, is_active FROM signup WHERE sno = ?`;

  db.query(sql, [sno], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: 'User not found' });

    res.json({ user: results[0] });
  });
});


// Submit Feedback API
router.post('/feedback', (req, res) => {
  const { sno, name, email, feedback } = req.body;

  const sql = `INSERT INTO feedback (sno, name, email, feedback) VALUES (?, ?, ?, ?)`;

  db.query(sql, [sno, name, email, feedback], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    res.json({ message: 'Feedback submitted successfully', feedbackId: result.insertId });
  });
});


// Get All Feedbacks API
router.get('/allfeedback', (req, res) => {
  const sql = `SELECT * FROM feedback ORDER BY sno DESC`;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    res.json({ feedbacks: results });
  });
});

// ==================== CHAT SUPPORT APIs ====================
router.post('/chat/send', async (req, res) => {
  const { sender_sno, message, user_sno } = req.body;

  if (!sender_sno || !message) {
    return res.status(400).json({ error: 'sender_sno and message are required' });
  }

  try {
    const senderResults = await runQuery(
      `SELECT sno, role, is_active FROM signup WHERE sno = ?`,
      [sender_sno]
    );

    if (!senderResults.length) {
      return res.status(404).json({ error: 'Sender not found' });
    }

    const sender = senderResults[0];
    if (sender.is_active === 0) {
      return res.status(403).json({ error: 'Sender account is inactive' });
    }

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    let conversationUserSno = sender.role === 'admin' ? user_sno : sender.sno;
    if (!conversationUserSno) {
      return res.status(400).json({ error: 'user_sno is required when sender is admin' });
    }

    const userResults = await runQuery(
      `SELECT sno, full_name FROM signup WHERE sno = ?`,
      [conversationUserSno]
    );

    if (!userResults.length) {
      return res.status(404).json({ error: 'User not found for this conversation' });
    }

    const adminRecord = sender.role === 'admin'
      ? sender
      : await getActiveAdminUser();

    const [{ count }] = await runQuery(
      `SELECT COUNT(*) as count FROM chat_messages WHERE user_sno = ?`,
      [conversationUserSno]
    );

    const insertSql = `
      INSERT INTO chat_messages (user_sno, admin_sno, sender_role, message, is_auto_reply)
      VALUES (?, ?, ?, ?, FALSE)
    `;

    const adminSnoForInsert = sender.role === 'admin'
      ? sender.sno
      : (adminRecord ? adminRecord.sno : null);

    const insertResult = await runQuery(
      insertSql,
      [conversationUserSno, adminSnoForInsert, sender.role, trimmedMessage]
    );

    const [savedMessage] = await runQuery(
      `SELECT id, user_sno, admin_sno, sender_role, message, is_auto_reply, created_at
       FROM chat_messages WHERE id = ?`,
      [insertResult.insertId]
    );

    let autoReply = null;
    if (sender.role === 'user' && Number(count) === 0 && adminRecord) {
      const autoResult = await runQuery(
        `
          INSERT INTO chat_messages (user_sno, admin_sno, sender_role, message, is_auto_reply)
          VALUES (?, ?, 'admin', ?, TRUE)
        `,
        [conversationUserSno, adminRecord.sno, CHAT_AUTO_REPLY_MESSAGE]
      );

      const [autoRow] = await runQuery(
        `SELECT id, user_sno, admin_sno, sender_role, message, is_auto_reply, created_at
         FROM chat_messages WHERE id = ?`,
        [autoResult.insertId]
      );
      autoReply = normalizeChatMessage(autoRow);
    }

    res.json({
      message: 'Chat message sent successfully',
      data: normalizeChatMessage(savedMessage),
      autoReply
    });
  } catch (error) {
    console.error('Failed to send chat message:', error);
    res.status(500).json({ error: 'Failed to send chat message' });
  }
});

router.get('/chat/messages/:sno', async (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID (sno) is required' });
  }

  try {
    const messages = await runQuery(
      `SELECT id, user_sno, admin_sno, sender_role, message, is_auto_reply, created_at
       FROM chat_messages
       WHERE user_sno = ?
       ORDER BY created_at ASC`,
      [sno]
    );

    res.json({
      message: 'Chat messages retrieved successfully',
      totalMessages: messages.length,
      messages: messages.map(normalizeChatMessage)
    });
  } catch (error) {
    console.error('Failed to load chat messages:', error);
    res.status(500).json({ error: 'Failed to load chat messages' });
  }
});

router.get('/chat/threads', async (_req, res) => {
  try {
    const threads = await runQuery(
      `SELECT
         cm.user_sno,
         s.full_name,
         s.email,
         MAX(cm.created_at) AS last_message_at,
         SUM(CASE WHEN cm.sender_role = 'user' THEN 1 ELSE 0 END) AS user_messages,
         SUM(CASE WHEN cm.sender_role = 'admin' THEN 1 ELSE 0 END) AS admin_messages
       FROM chat_messages cm
       JOIN signup s ON cm.user_sno = s.sno
       GROUP BY cm.user_sno, s.full_name, s.email
       ORDER BY last_message_at DESC`
    );

    res.json({
      message: 'Chat threads retrieved successfully',
      threads: threads.map((thread) => ({
        ...thread,
        last_message_at: formatTimestamp(thread.last_message_at)
      }))
    });
  } catch (error) {
    console.error('Failed to load chat threads:', error);
    res.status(500).json({ error: 'Failed to load chat threads' });
  }
});

// ==================== EMERGENCY CONTACT APIs ====================

// POST API - Save Emergency Contact (with 5 contact limit)
router.post('/emergency-contact/save', (req, res) => {
  const { sno, savedcontactname, phone_number, email } = req.body;

  // Validate required fields
  if (!sno || !savedcontactname || !phone_number || !email) {
    return res.status(400).json({ 
      error: 'sno, savedcontactname, phone_number, and email are required' 
    });
  }

  // Check if user already has 5 contacts
  const countQuery = 'SELECT COUNT(*) as contact_count FROM emergency_contact WHERE sno = ?';
  
  db.query(countQuery, [sno], (err, countResult) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    const contactCount = countResult[0].contact_count;
    
    if (contactCount >= 5) {
      return res.status(400).json({ 
        error: 'Maximum limit of 5 emergency contacts reached' 
      });
    }

    // Insert new emergency contact
    const insertQuery = `
      INSERT INTO emergency_contact (sno, savedcontactname, phone_number, email, created_at, updated_at) 
      VALUES (?, ?, ?, ?, NOW(), NOW())
    `;

    db.query(insertQuery, [sno, savedcontactname, phone_number, email], (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.status(201).json({ 
        message: 'Emergency contact saved successfully',
        contactId: result.insertId,
        totalContacts: contactCount + 1,
        contact: {
          id: result.insertId,
          sno,
          savedcontactname,
          phone_number,
          email
        }
      });
    });
  });
});

// GET API - Get All Emergency Contacts for a User
router.get('/emergency-contact/user/:sno', (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID (sno) is required' });
  }

  const query = `
    SELECT id, sno, savedcontactname, phone_number, email, created_at, updated_at 
    FROM emergency_contact 
    WHERE sno = ? 
    ORDER BY created_at DESC
  `;

  db.query(query, [sno], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({ 
      contacts: results,
      totalContacts: results.length,
      remainingSlots: 5 - results.length
    });
  });
});

// GET API - Get All Emergency Contacts (Admin view)
router.get('/emergency-contact/all', (req, res) => {
  const query = `
    SELECT id, sno, savedcontactname, phone_number, email, created_at, updated_at 
    FROM emergency_contact 
    ORDER BY sno, created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({ contacts: results });
  });
});

// DELETE API - Delete Emergency Contact
router.delete('/emergency-contact/delete/:id', (req, res) => {
  const { id } = req.params;

  const query = 'DELETE FROM emergency_contact WHERE id = ?';

  db.query(query, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Emergency contact not found' });
    }

    res.json({ message: 'Emergency contact deleted successfully' });
  });
});

// ==================== WARNINGS API ====================

// POST API - Create a new warning
router.post('/warnings', (req, res) => {
  const { sno, alert_type } = req.body;

  if (!sno || !alert_type) {
    return res.status(400).json({ error: 'User ID (sno) and alert type are required' });
  }

  const query = `
    INSERT INTO warnings (sno, alert_type) 
    VALUES (?, ?)
  `;

  db.query(query, [sno, alert_type], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.status(201).json({ 
      message: 'Warning created successfully',
      warningId: result.insertId,
      sno: sno,
      alert_type: alert_type
    });
  });
});

// GET API - Get all warnings for a user
router.get('/warnings/user/:sno', (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID (sno) is required' });
  }

  const query = `
    SELECT id, sno, alert_type, created_at 
    FROM warnings 
    WHERE sno = ? 
    ORDER BY created_at DESC
  `;

  db.query(query, [sno], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({ 
      warnings: results,
      totalWarnings: results.length
    });
  });
});

// GET API - Get all warnings (admin view)
router.get('/warnings', (req, res) => {
  const query = `
    SELECT id, sno, alert_type, created_at 
    FROM warnings 
    ORDER BY created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({ 
      warnings: results,
      totalWarnings: results.length
    });
  });
});


// DELETE API - Delete a warning
router.delete('/warnings/:id', (req, res) => {
  const { id } = req.params;

  const query = `DELETE FROM warnings WHERE id = ?`;

  db.query(query, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Warning not found' });
    }

    res.json({ message: 'Warning deleted successfully' });
  });
});


// ==================== EMERGENCY ALERT APIs ====================

// POST API - Send Emergency Alert to Emergency Contacts
router.post('/emergency-alert/send', (req, res) => {
  const { sno, alert_type, message, location, latitude, longitude } = req.body;

  // Validate required fields
  if (!sno || !alert_type) {
    return res.status(400).json({ 
      error: 'User ID (sno) and alert_type are required' 
    });
  }

  // First, get user details
  const userQuery = `SELECT full_name, email, phone_number FROM signup WHERE sno = ?`;
  
  db.query(userQuery, [sno], (err, userResults) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (userResults.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResults[0];

    // Get emergency contacts for the user
    const contactsQuery = `
      SELECT savedcontactname, phone_number, email 
      FROM emergency_contact 
      WHERE sno = ?
    `;

    db.query(contactsQuery, [sno], (err, contactResults) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (contactResults.length === 0) {
        return res.status(400).json({ 
          error: 'No emergency contacts found for this user' 
        });
      }


      // Create a comprehensive email template with all emergency contacts
      const createComprehensiveEmailTemplate = (user, alertType, message, location, contacts) => {
        const contactsList = contacts.map(contact => 
          `<li><strong>${contact.savedcontactname}</strong> - ${contact.phone_number}${contact.email ? ` | ${contact.email}` : ''}</li>`
        ).join('');

        return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Emergency Alert - Vigilant Voyage</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
            line-height: 1.6;
        }
        .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #ff4757, #ff3742);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: 600;
        }
        .alert-icon {
            font-size: 48px;
            margin-bottom: 10px;
        }
        .content {
            padding: 30px;
        }
        .alert-box {
            background: #fff5f5;
            border-left: 4px solid #ff4757;
            padding: 20px;
            margin: 20px 0;
            border-radius: 5px;
        }
        .alert-type {
            color: #ff4757;
            font-weight: bold;
            font-size: 18px;
            margin-bottom: 10px;
        }
        .user-info {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .info-row {
            display: flex;
            justify-content: space-between;
            margin: 10px 0;
            padding: 8px 0;
            border-bottom: 1px solid #e9ecef;
        }
        .info-row:last-child {
            border-bottom: none;
        }
        .info-label {
            font-weight: 600;
            color: #495057;
        }
        .info-value {
            color: #212529;
        }
        .location-info {
            background: #e3f2fd;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
        }
        .contacts-info {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
        }
        .urgent {
            animation: pulse 2s infinite;
        }
        @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.7; }
            100% { opacity: 1; }
        }
        .action-box {
            background: #d1ecf1;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .forward-instructions {
            background: #e8f5e8;
            border: 1px solid #c3e6c3;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header urgent">
            <div class="alert-icon">🚨</div>
            <h1>EMERGENCY ALERT</h1>
            <p>Vigilant Voyage Safety System</p>
        </div>
        
        <div class="content">
            <div class="alert-box">
                <div class="alert-type">${alertType.toUpperCase()}</div>
                <p><strong>Emergency Alert Triggered!</strong></p>
                <p>This is an emergency alert from the Vigilant Voyage app. Please forward this email to your emergency contacts immediately.</p>
            </div>

            <div class="user-info">
                <h3 style="margin-top: 0; color: #495057;">👤 User Information</h3>
                <div class="info-row">
                    <span class="info-label">Name:</span>
                    <span class="info-value">${user.full_name}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Email:</span>
                    <span class="info-value">${user.email}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Phone:</span>
                    <span class="info-value">${user.phone_number || 'Not provided'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Alert Time:</span>
                    <span class="info-value">${new Date().toLocaleString()}</span>
                </div>
            </div>

            ${message ? `
            <div class="alert-box">
                <h4 style="margin-top: 0; color: #ff4757;">📝 Additional Message:</h4>
                <p>${message}</p>
            </div>
            ` : ''}

            ${location ? `
            <div class="location-info">
                <h4 style="margin-top: 0; color: #1976d2;">📍 Location Information:</h4>
                <p><strong>Location:</strong> ${location}</p>
                ${latitude && longitude ? `
                <p><strong>Coordinates:</strong> ${latitude}, ${longitude}</p>
                <p><a href="https://www.google.com/maps?q=${latitude},${longitude}" target="_blank" style="color: #1976d2; text-decoration: none;">🗺️ View on Google Maps</a></p>
                ` : ''}
            </div>
            ` : ''}

            <div class="contacts-info">
                <h4 style="margin-top: 0; color: #856404;">📞 Emergency Contacts to Notify:</h4>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    ${contactsList}
                </ul>
            </div>

            <div class="forward-instructions">
                <h4 style="margin-top: 0; color: #155724;">📧 Forward Instructions:</h4>
                <ol>
                    <li>Forward this entire email to all your emergency contacts listed above</li>
                    <li>Call each contact immediately to ensure they receive the alert</li>
                    <li>Share your current location and situation details</li>
                    <li>Keep this email for your records</li>
                </ol>
            </div>

            <div class="action-box">
                <h4 style="margin-top: 0; color: #0c5460;">⚠️ Important Actions:</h4>
                <ul>
                    <li>Stay calm and assess your situation</li>
                    <li>Contact local emergency services if needed (911, police, medical)</li>
                    <li>Share your location with trusted contacts</li>
                    <li>Keep your phone charged and accessible</li>
                </ul>
            </div>

            <div style="background: #f8d7da; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #f5c6cb;">
                <p style="margin: 0; color: #721c24;"><strong>Note:</strong> This is an automated emergency alert from the Vigilant Voyage safety application. Please take appropriate action based on your situation.</p>
            </div>
        </div>

        <div class="footer">
            <p><strong>Vigilant Voyage</strong> - Your Safety Companion</p>
            <p>This email was sent automatically by the emergency alert system.</p>
            <p>For support, contact: vigilantvoyage@gmail.com</p>
        </div>
    </div>
</body>
</html>
        `;
      };

      // Send one comprehensive email to the user
      const emailTemplate = createComprehensiveEmailTemplate(
        user,
        alert_type,
        message,
        location,
        contactResults
      );

      const recipientEmails = Array.from(
        new Set(
          [user.email, ...contactResults.map(contact => contact.email).filter(Boolean)]
        )
      );

      const mailOptions = {
        from: 'vigilantvoyage@gmail.com',
        to: recipientEmails.length ? recipientEmails : user.email,
        subject: `🚨 EMERGENCY ALERT - ${user.full_name} - Forward to Emergency Contacts`,
        html: emailTemplate
      };

      // First, save the alert to the database
      const saveAlertQuery = `
        INSERT INTO alerts (sno, alert_type, message, location, latitude, longitude, status, email_sent, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, 'pending', FALSE, NOW())
      `;

      console.log('Attempting to save alert with data:', {
        sno, alert_type, message, location, latitude, longitude
      });

      db.query(saveAlertQuery, [sno, alert_type, message || null, location || null, latitude || null, longitude || null], (err, alertResult) => {
        if (err) {
          console.error('Failed to save alert to database:', err);
          console.error('SQL Error Details:', {
            code: err.code,
            errno: err.errno,
            sqlState: err.sqlState,
            sqlMessage: err.sqlMessage
          });
          return res.status(500).json({ 
            error: 'Failed to save emergency alert',
            details: err.message,
            sqlError: err.sqlMessage
          });
        }

        console.log('Alert saved successfully with ID:', alertResult.insertId);

        const alertId = alertResult.insertId;

        if (!transporter || !emailConfig) {
          console.log('Email skipped - Gmail credentials not configured');
          const updateFailedQuery = `UPDATE alerts SET status = 'failed', updated_at = NOW() WHERE id = ?`;
          db.query(updateFailedQuery, [alertId]);

          return res.status(500).json({
            error: 'Email service not configured',
            alertId: alertId,
            instructions: 'Please configure email credentials to send alerts'
          });
        }

        transporter.sendMail(mailOptions, (error, info) => {
          if (error) {
            console.error('Emergency alert email failed:', error.message);
            
            const updateFailedQuery = `UPDATE alerts SET status = 'failed', updated_at = NOW() WHERE id = ?`;
            db.query(updateFailedQuery, [alertId]);

            return res.status(500).json({
              error: 'Failed to send emergency alert email',
              details: error.message
            });
          }

          console.log('Emergency alert email sent:', info.messageId);

          const updateSuccessQuery = `
            UPDATE alerts 
            SET status = 'sent', email_sent = TRUE, email_message_id = ?, updated_at = NOW() 
            WHERE id = ?
          `;
          db.query(updateSuccessQuery, [info.messageId, alertId]);

          res.status(200).json({
            message: 'Emergency alert email sent successfully',
            alertId: alertId,
            user: {
              name: user.full_name,
              email: user.email,
              phone: user.phone_number
            },
            alertDetails: {
              type: alert_type,
              message: message,
              location: location,
              timestamp: new Date().toISOString()
            },
            emailResults: {
              emailSent: true,
              messageId: info.messageId
            },
            contacts: contactResults.map(contact => ({
              name: contact.savedcontactname,
              phone: contact.phone_number,
              email: contact.email
            })),
            instructions: "Email sent to user. Please forward this email to all emergency contacts listed."
          });
        });
      });
    });
  });
});

// GET API - Get Emergency Alert History for a User
router.get('/emergency-alert/history/:sno', (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID (sno) is required' });
  }

  const query = `
    SELECT 
      a.id,
      a.sno,
      a.alert_type,
      a.message,
      a.location,
      a.latitude,
      a.longitude,
      a.status,
      a.email_sent,
      a.email_message_id,
      a.created_at,
      a.updated_at,
      s.full_name,
      s.email as user_email,
      s.phone_number
    FROM alerts a
    JOIN signup s ON a.sno = s.sno
    WHERE a.sno = ?
    ORDER BY a.created_at DESC
  `;

  db.query(query, [sno], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({
      message: 'Emergency alert history retrieved successfully',
      totalAlerts: results.length,
      alerts: results.map(alert => ({
        id: alert.id,
        alertType: alert.alert_type,
        message: alert.message,
        location: alert.location,
        coordinates: {
          latitude: alert.latitude,
          longitude: alert.longitude
        },
        status: alert.status,
        emailSent: alert.email_sent,
        emailMessageId: alert.email_message_id,
        createdAt: alert.created_at,
        updatedAt: alert.updated_at,
        user: {
          name: alert.full_name,
          email: alert.user_email,
          phone: alert.phone_number
        }
      }))
    });
  });
});

// GET API - Get All Emergency Alerts (Admin view)
router.get('/emergency-alert/all', (req, res) => {
  const query = `
    SELECT 
      a.id,
      a.sno,
      a.alert_type,
      a.message,
      a.location,
      a.latitude,
      a.longitude,
      a.status,
      a.email_sent,
      a.email_message_id,
      a.created_at,
      a.updated_at,
      s.full_name,
      s.email as user_email,
      s.phone_number
    FROM alerts a
    JOIN signup s ON a.sno = s.sno
    ORDER BY a.created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({
      message: 'All emergency alerts retrieved successfully',
      totalAlerts: results.length,
      alerts: results.map(alert => ({
        id: alert.id,
        userId: alert.sno,
        alertType: alert.alert_type,
        message: alert.message,
        location: alert.location,
        coordinates: {
          latitude: alert.latitude,
          longitude: alert.longitude
        },
        status: alert.status,
        emailSent: alert.email_sent,
        emailMessageId: alert.email_message_id,
        createdAt: alert.created_at,
        updatedAt: alert.updated_at,
        user: {
          name: alert.full_name,
          email: alert.user_email,
          phone: alert.phone_number
        }
      }))
    });
  });
});

// DELETE API - Delete an Emergency Alert (Admin action)
router.delete('/emergency-alert/:id', (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: 'Alert ID is required' });
  }

  const deleteQuery = 'DELETE FROM alerts WHERE id = ?';

  db.query(deleteQuery, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ message: 'Emergency alert deleted successfully' });
  });
});

// GET API - Get Alert Statistics
router.get('/emergency-alert/stats/:sno', (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID (sno) is required' });
  }

  const statsQuery = `
    SELECT 
      COUNT(*) as total_alerts,
      SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_alerts,
      SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_alerts,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_alerts,
      SUM(CASE WHEN email_sent = TRUE THEN 1 ELSE 0 END) as emails_sent,
      COUNT(DISTINCT alert_type) as unique_alert_types
    FROM alerts 
    WHERE sno = ?
  `;

  const recentAlertsQuery = `
    SELECT alert_type, created_at
    FROM alerts 
    WHERE sno = ?
    ORDER BY created_at DESC
    LIMIT 5
  `;

  db.query(statsQuery, [sno], (err, statsResults) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    db.query(recentAlertsQuery, [sno], (err, recentResults) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json({
        message: 'Alert statistics retrieved successfully',
        statistics: statsResults[0],
        recentAlerts: recentResults
      });
    });
  });
});

// ==================== RECENT IMAGES AND VIDEOS APIs ====================

// POST API - Upload Image or Video
router.post('/media/upload', upload.single('media'), (req, res) => {
  const { sno } = req.body;

  // Validate required fields
  if (!sno) {
    return res.status(400).json({ 
      error: 'User ID (sno) is required' 
    });
  }

  if (!req.file) {
    return res.status(400).json({ 
      error: 'No file uploaded. Please select an MP4 video file.' 
    });
  }

  // Prepare file data (only videos)
  const fileData = {
    sno: sno,
    file_name: req.file.filename,
    original_name: req.file.originalname,
    file_path: req.file.path,
    file_size: req.file.size,
    mime_type: req.file.mimetype
  };

  // Insert file record into database
  const insertQuery = `
    INSERT INTO recent_videos (sno, file_name, original_name, file_path, file_size, mime_type, created_at) 
    VALUES (?, ?, ?, ?, ?, ?, NOW())
  `;

  db.query(insertQuery, [
    fileData.sno,
    fileData.file_name,
    fileData.original_name,
    fileData.file_path,
    fileData.file_size,
    fileData.mime_type
  ], (err, result) => {
    if (err) {
      // Delete uploaded file if database insert fails
      fs.unlink(req.file.path, (unlinkErr) => {
        if (unlinkErr) console.error('Failed to delete uploaded file:', unlinkErr);
      });
      
      return res.status(500).json({ 
        error: 'Failed to save file information',
        details: err.message 
      });
    }

    res.status(201).json({
      message: 'MP4 video uploaded successfully',
      fileId: result.insertId,
      fileData: {
        id: result.insertId,
        sno: fileData.sno,
        fileName: fileData.file_name,
        originalName: fileData.original_name,
        fileSize: fileData.file_size,
        mimeType: fileData.mime_type,
        filePath: fileData.file_path,
        fileUrl: `/uploads/videos/${fileData.file_name}`,
        createdAt: new Date().toISOString()
      }
    });
  });
});

// GET API - Get All Videos for a User
router.get('/media/user/:sno', (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID (sno) is required' });
  }

  const query = `
    SELECT 
      r.id,
      r.sno,
      r.file_name,
      r.original_name,
      r.file_path,
      r.file_size,
      r.mime_type,
      r.created_at,
      r.updated_at,
      s.full_name,
      s.email
    FROM recent_videos r
    JOIN signup s ON r.sno = s.sno
    WHERE r.sno = ?
    ORDER BY r.created_at DESC
  `;

  db.query(query, [sno], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    // Convert file paths to URLs for easier access
    const mediaWithUrls = results.map(media => ({
      id: media.id,
      sno: media.sno,
      fileName: media.file_name,
      originalName: media.original_name,
      fileSize: media.file_size,
      mimeType: media.mime_type,
      fileUrl: `/uploads/videos/${media.file_name}`,
      createdAt: media.created_at,
      updatedAt: media.updated_at,
      user: {
        name: media.full_name,
        email: media.email
      }
    }));

    res.json({
      message: 'Media files retrieved successfully',
      totalFiles: results.length,
      media: mediaWithUrls
    });
  });
});

// GET API - Get All Videos (Admin view)
router.get('/media/all', (req, res) => {
  const query = `
    SELECT 
      r.id,
      r.sno,
      r.file_name,
      r.original_name,
      r.file_path,
      r.file_size,
      r.mime_type,
      r.created_at,
      r.updated_at,
      s.full_name,
      s.email
    FROM recent_videos r
    JOIN signup s ON r.sno = s.sno
    ORDER BY r.created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    // Convert file paths to URLs for easier access
    const mediaWithUrls = results.map(media => ({
      id: media.id,
      sno: media.sno,
      fileName: media.file_name,
      originalName: media.original_name,
      fileSize: media.file_size,
      mimeType: media.mime_type,
      fileUrl: `/uploads/videos/${media.file_name}`,
      createdAt: media.created_at,
      updatedAt: media.updated_at,
      user: {
        name: media.full_name,
        email: media.email
      }
    }));

    res.json({
      message: 'All media files retrieved successfully',
      totalFiles: results.length,
      media: mediaWithUrls
    });
  });
});

// GET API - Get Media Statistics for a User
router.get('/media/stats/:sno', (req, res) => {
  const { sno } = req.params;

  if (!sno) {
    return res.status(400).json({ error: 'User ID (sno) is required' });
  }

  const statsQuery = `
    SELECT 
      COUNT(*) as total_videos,
      SUM(file_size) as total_size,
      MAX(created_at) as last_upload
    FROM recent_videos 
    WHERE sno = ?
  `;

  const recentFilesQuery = `
    SELECT file_name, created_at
    FROM recent_videos 
    WHERE sno = ?
    ORDER BY created_at DESC
    LIMIT 5
  `;

  db.query(statsQuery, [sno], (err, statsResults) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    db.query(recentFilesQuery, [sno], (err, recentResults) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json({
        message: 'Video statistics retrieved successfully',
        statistics: statsResults[0],
        recentFiles: recentResults
      });
    });
  });
});

// DELETE API - Delete Video File
router.delete('/media/delete/:id', (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: 'File ID is required' });
  }

  // First get file information
  const selectQuery = 'SELECT file_path FROM recent_videos WHERE id = ?';
  
  db.query(selectQuery, [id], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ error: 'File not found' });
    }

    const filePath = results[0].file_path;

    // Delete from database
    const deleteQuery = 'DELETE FROM recent_videos WHERE id = ?';
    
    db.query(deleteQuery, [id], (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'File not found' });
      }

      // Delete physical file
      fs.unlink(filePath, (unlinkErr) => {
        if (unlinkErr) {
          console.error('Failed to delete physical file:', unlinkErr);
          // Still return success since database record is deleted
        }
      });

      res.json({ message: 'File deleted successfully' });
    });
  });
});

// ==================== DASHBOARD OVERVIEW API ====================
router.get('/dashboard/overview', async (req, res) => {
  try {
    const queryPromises = await Promise.all([
      runQuery('SELECT COUNT(*) AS count FROM signup'),
      runQuery('SELECT COUNT(*) AS count FROM alerts'),
      runQuery('SELECT COUNT(*) AS count FROM warnings'),
      runQuery('SELECT COUNT(*) AS count FROM emergency_contact'),
      runQuery('SELECT COUNT(*) AS count FROM recent_videos'),
      runQuery('SELECT COUNT(*) AS count FROM feedback'),
      runQuery(`SELECT alert_type AS label, COUNT(*) AS value FROM alerts GROUP BY alert_type ORDER BY value DESC`),
      runQuery(`SELECT status AS label, COUNT(*) AS value FROM alerts GROUP BY status`),
      runQuery(`SELECT alert_type AS label, COUNT(*) AS value FROM warnings GROUP BY alert_type ORDER BY value DESC`),
      runQuery(`SELECT DATE_FORMAT(created_at, '%Y-%m') AS label, COUNT(*) AS value FROM signup GROUP BY label ORDER BY label DESC LIMIT 6`),
      runQuery(`SELECT DATE_FORMAT(created_at, '%Y-%m') AS label, COUNT(*) AS value FROM alerts GROUP BY label ORDER BY label DESC LIMIT 6`),
      runQuery(`SELECT DATE_FORMAT(created_at, '%Y-%m') AS label, COUNT(*) AS value FROM feedback GROUP BY label ORDER BY label DESC LIMIT 6`),
      runQuery(`SELECT s.full_name AS label, COUNT(ec.id) AS value FROM emergency_contact ec JOIN signup s ON ec.sno = s.sno GROUP BY ec.sno ORDER BY value DESC LIMIT 5`),
      runQuery(`SELECT sno, full_name, email, phone_number, created_at FROM signup ORDER BY created_at DESC LIMIT 5`),
      runQuery(`SELECT id, sno, alert_type, status, created_at FROM alerts ORDER BY created_at DESC LIMIT 5`),
      runQuery(`SELECT id, name, email, feedback, created_at FROM feedback ORDER BY created_at DESC LIMIT 5`),
      runQuery(`SELECT id, sno, file_name, original_name, created_at FROM recent_videos ORDER BY created_at DESC LIMIT 5`)
    ]);

    const [
      totalUsersResult,
      totalAlertsResult,
      totalWarningsResult,
      totalContactsResult,
      totalVideosResult,
      totalFeedbacksResult,
      alertsByTypeResult,
      alertsByStatusResult,
      warningsByTypeResult,
      userGrowthResult,
      alertsByMonthResult,
      feedbackTrendResult,
      contactsLeaderboardResult,
      latestUsersResult,
      latestAlertsResult,
      latestFeedbacksResult,
      latestVideosResult
    ] = queryPromises;

    const asCount = (rows) => (rows[0] ? rows[0].count : 0);
    const formatSeries = (rows) => rows.map(({ label, value }) => ({ label, value }));

    res.json({
      message: 'Dashboard overview fetched successfully',
      summary: {
        totalUsers: asCount(totalUsersResult),
        totalAlerts: asCount(totalAlertsResult),
        totalWarnings: asCount(totalWarningsResult),
        totalEmergencyContacts: asCount(totalContactsResult),
        totalEmergencyVideos: asCount(totalVideosResult),
        totalFeedbacks: asCount(totalFeedbacksResult)
      },
      charts: {
        alertsByType: formatSeries(alertsByTypeResult),
        alertsByStatus: formatSeries(alertsByStatusResult),
        warningsByType: formatSeries(warningsByTypeResult),
        userGrowth: formatSeries([...userGrowthResult].reverse()),
        alertsByMonth: formatSeries([...alertsByMonthResult].reverse()),
        feedbackTrend: formatSeries([...feedbackTrendResult].reverse()),
        contactsLeaderboard: formatSeries(contactsLeaderboardResult)
      },
      recent: {
        users: latestUsersResult.map((user) => ({
          sno: user.sno,
          name: user.full_name,
          email: user.email,
          phone: user.phone_number,
          createdAt: user.created_at
        })),
        alerts: latestAlertsResult.map((alert) => ({
          id: alert.id,
          userId: alert.sno,
          type: alert.alert_type,
          status: alert.status,
          createdAt: alert.created_at
        })),
        feedbacks: latestFeedbacksResult.map((feedback) => ({
          id: feedback.id,
          name: feedback.name,
          email: feedback.email,
          comment: feedback.feedback,
          createdAt: feedback.created_at
        })),
        videos: latestVideosResult.map((video) => ({
          id: video.id,
          userId: video.sno,
          name: video.original_name,
          fileName: video.file_name,
          fileUrl: `/uploads/videos/${video.file_name}`,
          createdAt: video.created_at
        }))
      }
    });
  } catch (error) {
    console.error('Failed to load dashboard overview:', error);
    res.status(500).json({ error: 'Failed to load dashboard overview' });
  }
});

module.exports = router;