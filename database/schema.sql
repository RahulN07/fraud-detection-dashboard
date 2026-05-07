-- ============================================================
-- Fraud Detection Analysis Dashboard - Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS fraud_detection;
USE fraud_detection;

-- Users table (admin authentication)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'analyst', 'viewer') DEFAULT 'analyst',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    INDEX idx_email (email),
    INDEX idx_username (username)
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id VARCHAR(100) UNIQUE NOT NULL,
    v1 FLOAT, v2 FLOAT, v3 FLOAT, v4 FLOAT, v5 FLOAT,
    v6 FLOAT, v7 FLOAT, v8 FLOAT, v9 FLOAT, v10 FLOAT,
    v11 FLOAT, v12 FLOAT, v13 FLOAT, v14 FLOAT, v15 FLOAT,
    v16 FLOAT, v17 FLOAT, v18 FLOAT, v19 FLOAT, v20 FLOAT,
    v21 FLOAT, v22 FLOAT, v23 FLOAT, v24 FLOAT, v25 FLOAT,
    v26 FLOAT, v27 FLOAT, v28 FLOAT,
    amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    time_seconds FLOAT DEFAULT 0,
    is_fraud BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_transaction_id (transaction_id),
    INDEX idx_is_fraud (is_fraud),
    INDEX idx_created_at (created_at)
);

-- Predictions table
CREATE TABLE IF NOT EXISTS predictions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id VARCHAR(100) NOT NULL,
    rf_prediction BOOLEAN NOT NULL,
    rf_probability FLOAT NOT NULL,
    ann_prediction BOOLEAN NOT NULL,
    ann_probability FLOAT NOT NULL,
    final_verdict BOOLEAN NOT NULL,
    risk_score FLOAT NOT NULL,
    models_agree BOOLEAN NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id) ON DELETE CASCADE,
    INDEX idx_transaction_id (transaction_id),
    INDEX idx_final_verdict (final_verdict),
    INDEX idx_risk_score (risk_score)
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    report_name VARCHAR(255) NOT NULL,
    report_type ENUM('fraud_summary', 'transaction_log', 'model_performance', 'custom') DEFAULT 'fraud_summary',
    generated_by INT NOT NULL,
    date_from DATE NULL,
    date_to DATE NULL,
    total_transactions INT DEFAULT 0,
    total_fraud INT DEFAULT 0,
    fraud_rate FLOAT DEFAULT 0.0,
    file_path VARCHAR(500) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (generated_by) REFERENCES users(id),
    INDEX idx_generated_by (generated_by),
    INDEX idx_created_at (created_at)
);

-- ============================================================
-- Seed default admin user (password: Admin@123)
-- ============================================================
INSERT INTO users (username, email, hashed_password, role) VALUES
('admin', 'admin@frauddetect.com', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'admin')
ON DUPLICATE KEY UPDATE username = username;
