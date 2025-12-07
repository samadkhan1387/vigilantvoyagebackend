-- =====================================================
-- VV APP - Complete Database Setup
-- Database: vigilant_voyage
-- =====================================================

-- Create Database
CREATE DATABASE IF NOT EXISTS vigilant_voyage;
USE vigilant_voyage;

-- =====================================================
-- 1. SIGNUP TABLE (Main User Table)
-- =====================================================
CREATE TABLE IF NOT EXISTS signup (
    sno INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20),
    date_of_birth DATE,
    role ENUM('admin', 'user') DEFAULT 'user' COMMENT 'User role: admin or user',
    is_active TINYINT(1) DEFAULT 1 COMMENT 'Account active status: 1 = active, 0 = inactive',
    otp VARCHAR(6),
    otp_expiry TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_phone (phone_number),
    INDEX idx_role (role),
    INDEX idx_is_active (is_active)
);

-- =====================================================
-- 2. EMERGENCY CONTACT TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS emergency_contact (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sno INT NOT NULL,
    savedcontactname VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sno (sno),
    INDEX idx_phone (phone_number),
    INDEX idx_email (email),
    FOREIGN KEY (sno) REFERENCES signup(sno) ON DELETE CASCADE
);

-- =====================================================
-- 3. WARNINGS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS warnings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sno INT NOT NULL,
    alert_type VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sno (sno),
    INDEX idx_created_at (created_at),
    INDEX idx_alert_type (alert_type),
    FOREIGN KEY (sno) REFERENCES signup(sno) ON DELETE CASCADE
);

-- =====================================================
-- 4. ALERTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sno INT NOT NULL,
    alert_type VARCHAR(100) NOT NULL,
    message TEXT,
    location VARCHAR(255),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    status ENUM('sent', 'failed', 'pending') DEFAULT 'sent',
    email_sent BOOLEAN DEFAULT FALSE,
    email_message_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sno (sno),
    INDEX idx_alert_type (alert_type),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (sno) REFERENCES signup(sno) ON DELETE CASCADE
);

-- =====================================================
-- 5. RECENT VIDEOS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS recent_videos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sno INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT,
    mime_type VARCHAR(100),
    duration INT DEFAULT NULL COMMENT 'Video duration in seconds',
    resolution VARCHAR(20) DEFAULT NULL COMMENT 'Video resolution (e.g., 1920x1080)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sno (sno),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (sno) REFERENCES signup(sno) ON DELETE CASCADE
);

-- =====================================================
-- 6. FEEDBACK TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sno INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    feedback TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sno (sno),
    INDEX idx_email (email),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (sno) REFERENCES signup(sno) ON DELETE CASCADE
);

-- =====================================================
-- 7. CHAT MESSAGES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS chat_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_sno INT NOT NULL COMMENT 'User participating in the chat thread',
    admin_sno INT DEFAULT NULL COMMENT 'Admin assigned/responding to the thread',
    sender_role ENUM('user', 'admin') NOT NULL,
    message TEXT NOT NULL,
    is_auto_reply BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_sno (user_sno),
    INDEX idx_admin_sno (admin_sno),
    INDEX idx_sender_role (sender_role),
    INDEX idx_created_at_chat (created_at),
    FOREIGN KEY (user_sno) REFERENCES signup(sno) ON DELETE CASCADE,
    FOREIGN KEY (admin_sno) REFERENCES signup(sno) ON DELETE SET NULL
);

-- =====================================================
-- MIGRATION: Add chat_messages table to existing database
-- Run this ONLY if you have an existing database without chat_messages table
-- =====================================================
-- CREATE TABLE chat_messages (
--     id INT AUTO_INCREMENT PRIMARY KEY,
--     user_sno INT NOT NULL,
--     admin_sno INT DEFAULT NULL,
--     sender_role ENUM('user', 'admin') NOT NULL,
--     message TEXT NOT NULL,
--     is_auto_reply BOOLEAN DEFAULT FALSE,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     INDEX idx_user_sno (user_sno),
--     INDEX idx_admin_sno (admin_sno),
--     INDEX idx_sender_role (sender_role),
--     INDEX idx_created_at_chat (created_at),
--     FOREIGN KEY (user_sno) REFERENCES signup(sno) ON DELETE CASCADE,
--     FOREIGN KEY (admin_sno) REFERENCES signup(sno) ON DELETE SET NULL
-- );

-- =====================================================
-- MIGRATION: Add role and is_active columns to existing signup table
-- Run this ONLY if you have an existing database without these columns
-- Note: Check if columns exist before running, or handle errors if they already exist
-- =====================================================
-- Step 1: Add role column (if it doesn't exist)
-- ALTER TABLE signup 
-- ADD COLUMN role ENUM('admin', 'user') DEFAULT 'user' COMMENT 'User role: admin or user' AFTER date_of_birth;
-- 
-- Step 2: Add is_active column (if it doesn't exist)
-- ALTER TABLE signup 
-- ADD COLUMN is_active TINYINT(1) DEFAULT 1 COMMENT 'Account active status: 1 = active, 0 = inactive' AFTER role;
-- 
-- Step 3: Add indexes (if they don't exist)
-- ALTER TABLE signup 
-- ADD INDEX idx_role (role);
-- 
-- ALTER TABLE signup 
-- ADD INDEX idx_is_active (is_active);