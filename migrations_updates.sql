-- Migration script for YatraSathi updates
-- 1. BillingMaster updates (TVL_001 database)
ALTER TABLE billingMaster
  ADD COLUMN IF NOT EXISTS bill_type ENUM('R', 'C') DEFAULT 'R' COMMENT 'R = Reservation Bill, C = Cancellation Bill',
  ADD COLUMN IF NOT EXISTS srv_chg_2 DECIMAL(10, 2) DEFAULT 0 COMMENT 'SCPA / VIP charges under ministry quota (already included in service charge)',
  ADD COLUMN IF NOT EXISTS railway_deduction DECIMAL(10, 2) DEFAULT 0 COMMENT 'Amount deducted by railway on cancellation';

-- 2. Receipt discount fields
ALTER TABLE rcReceipt
  ADD COLUMN IF NOT EXISTS rc_discount_input VARCHAR(30) NULL COMMENT 'Raw discount input (e.g. 100 or 25%)',
  ADD COLUMN IF NOT EXISTS rc_discount_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00 COMMENT 'Calculated discount amount';

-- 3. Payment discount fields
ALTER TABLE pyXpayment
  ADD COLUMN IF NOT EXISTS py_discount_input VARCHAR(30) NULL COMMENT 'Raw discount input (e.g. 100 or 25%)',
  ADD COLUMN IF NOT EXISTS py_discount_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00 COMMENT 'Calculated discount amount';

-- 4. Credit Note table
CREATE TABLE IF NOT EXISTS cnCreditNote (
  cn_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  cn_entry_no VARCHAR(30) NOT NULL UNIQUE,
  cn_date DATE NOT NULL,
  cn_customer_id VARCHAR(15) NULL,
  cn_customer_name VARCHAR(150) NOT NULL,
  cn_customer_phone VARCHAR(20) NULL,
  cn_bill_no VARCHAR(30) NULL,
  cn_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  cn_reason TEXT NULL,
  cn_created_by INT NULL,
  cn_created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 5. Debit Note table
CREATE TABLE IF NOT EXISTS dnDebitNote (
  dn_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  dn_entry_no VARCHAR(30) NOT NULL UNIQUE,
  dn_date DATE NOT NULL,
  dn_customer_id VARCHAR(15) NULL,
  dn_customer_name VARCHAR(150) NOT NULL,
  dn_customer_phone VARCHAR(20) NULL,
  dn_bill_no VARCHAR(30) NULL,
  dn_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  dn_reason TEXT NULL,
  dn_created_by INT NULL,
  dn_created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
