-- ============================================================================
-- Mobile Recharge and Plan Manager - MySQL 8.0 Database Schema
-- Database: recharge_manager
-- Tables: subscribers, plans, recharges
-- Execute in MySQL Workbench before starting the Java Spring Boot backend.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS recharge_manager
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE recharge_manager;

-- ----------------------------------------------------------------------------
-- TABLE 1: SUBSCRIBERS
-- Stores subscriber registration, authentication hash, and account status.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subscribers (
    subscriber_id      INT            NOT NULL AUTO_INCREMENT,
    full_name          VARCHAR(120)   NOT NULL,
    email              VARCHAR(160)   NOT NULL,
    mobile_number      VARCHAR(20)    NOT NULL,
    password           VARCHAR(255)   NOT NULL,
    registration_date  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status             VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT pk_subscribers PRIMARY KEY (subscriber_id),
    CONSTRAINT uq_subscribers_email UNIQUE (email),
    CONSTRAINT uq_subscribers_mobile UNIQUE (mobile_number),
    CONSTRAINT chk_subscribers_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED'))
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- TABLE 2: PLANS
-- Stores available mobile recharge plans and their tariff benefits.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plans (
    plan_id            INT            NOT NULL AUTO_INCREMENT,
    plan_name          VARCHAR(120)   NOT NULL,
    price              DECIMAL(10, 2) NOT NULL,
    validity_days      INT            NOT NULL,
    data_limit         VARCHAR(80)    NOT NULL,
    calling_benefits   VARCHAR(120)   NOT NULL,
    sms_benefits       VARCHAR(80)    NOT NULL,
    category           VARCHAR(60)    NOT NULL,
    description        TEXT           NOT NULL,
    status             VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT pk_plans PRIMARY KEY (plan_id),
    CONSTRAINT chk_plans_price CHECK (price > 0),
    CONSTRAINT chk_plans_validity CHECK (validity_days > 0),
    CONSTRAINT chk_plans_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- TABLE 3: RECHARGES
-- Stores all recharge transactions performed by subscribers.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recharges (
    recharge_id        INT            NOT NULL AUTO_INCREMENT,
    subscriber_id      INT            NOT NULL,
    plan_id            INT            NOT NULL,
    mobile_number      VARCHAR(20)    NOT NULL,
    recharge_amount    DECIMAL(10, 2) NOT NULL,
    recharge_date      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expiry_date        DATE           NOT NULL,
    payment_method     VARCHAR(50)    NOT NULL,
    payment_status     VARCHAR(30)    NOT NULL DEFAULT 'PAID',
    recharge_status    VARCHAR(30)    NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT pk_recharges PRIMARY KEY (recharge_id),
    CONSTRAINT fk_recharges_subscriber FOREIGN KEY (subscriber_id)
        REFERENCES subscribers(subscriber_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_recharges_plan FOREIGN KEY (plan_id)
        REFERENCES plans(plan_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT chk_recharges_amount CHECK (recharge_amount > 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- ADMIN CREDENTIALS TABLE (supports first-run admin setup in MySQL)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_credentials (
    admin_id           INT            NOT NULL AUTO_INCREMENT,
    admin_email        VARCHAR(160)   NOT NULL,
    password_hash      VARCHAR(255)   NOT NULL,
    created_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_admin_credentials PRIMARY KEY (admin_id),
    CONSTRAINT uq_admin_email UNIQUE (admin_email)
) ENGINE=InnoDB;

CREATE INDEX idx_recharges_subscriber ON recharges(subscriber_id);
CREATE INDEX idx_recharges_plan ON recharges(plan_id);
CREATE INDEX idx_plans_category ON plans(category);
