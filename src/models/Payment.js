const { DataTypes } = require('sequelize');
const { sequelize, BaseModel } = require('./baseModel');

/**
 * Payment Model (Voucher entry payments)
 * Handles payment transactions and records
 */
const Payment = sequelize.define('pyXpayment', {
  py_pymtid: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
    allowNull: false,
    comment: 'Payment ID'
  },
  
  py_entry_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    comment: 'Auto-generated entry number'
  },
  
  py_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    comment: 'Payment date'
  },
  
  py_entry_type: {
    type: DataTypes.ENUM('Debit', 'Credit'),
    allowNull: false,
    defaultValue: 'Debit',
    comment: 'Entry type: Debit (Payment Out) | Credit (Refund In)'
  },
  
  py_customer_name: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Customer name'
  },
  
  py_customer_phone: {
    type: DataTypes.STRING(15),
    allowNull: true,
    comment: 'Customer phone'
  },

  py_cusid: {
    type: DataTypes.STRING(15),
    allowNull: true,
    comment: 'Customer ID (FK to cuXcustomer.cu_cusid)',
    references: {
      model: 'cuXcustomer',
      key: 'cu_cusid'
    }
  },
  
  py_amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: 'Payment amount'
  },
  py_discount_input: {
    type: DataTypes.STRING(30),
    allowNull: true,
    comment: 'Raw discount input (e.g. "100" or "25%")'
  },
  py_discount_amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: 'Calculated discount amount'
  },
  
  py_ref_number: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'Reference number'
  },

  utr_number: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Global unique UTR number'
  },


  
  py_bank_account: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Bank account name'
  },

  py_payment_mode: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'Payment mode (Cash, Bank, UPI, etc.)'
  },

  attachment_path: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'Path to payment proof image'
  },
  attachment_mime: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'MIME type of payment proof image'
  },

  py_narration: {
    type: DataTypes.STRING(200),
    allowNull: true,
    comment: 'Narration / description'
  },
  
  py_balance: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: 'Current balance'
  },
  
  py_total_credit: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: 'Total credit amount'
  },
  
  py_total_debit: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: 'Total debit amount'
  },
  
  py_created_by: {
    type: DataTypes.STRING(15),
    allowNull: false,
    comment: 'User ID who created the payment'
  },
  
  py_status: {
    type: DataTypes.ENUM('Active', 'Inactive', 'Deleted'),
    allowNull: false,
    defaultValue: 'Active',
    comment: 'Payment status'
  },
  
  // Audit fields from BaseModel
  ...BaseModel,
  
  entered_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Entered By User ID'
  },
  entered_on: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: 'Entered On'
  },
  modified_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Modified By User ID'
  },
  modified_on: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Modified On'
  },
  closed_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Closed By User ID'
  },
  closed_on: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Closed On'
  },
  status: {
    type: DataTypes.ENUM('OPEN', 'CLOSED', 'CANCELLED'),
    defaultValue: 'OPEN',
    comment: 'Record Status'
  },
  is_reconciled: {
    type: DataTypes.TINYINT(1),
    defaultValue: 0,
    comment: 'Is Reconciled'
  },
  reconciled_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Reconciled By User ID'
  },
  reconciled_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Reconciliation Timestamp'
  },
  reconciliation_remarks: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Reconciliation Remarks'
  }
  
}, {
  tableName: 'pyXpayment',
  timestamps: true,
  hooks: {
    beforeCreate: (payment, options) => {
      // Legacy hooks
      if (options && options.userId) {
        if (!payment.eby)  payment.eby  = options.userId;
        if (!payment.edtm) payment.edtm = new Date();
        payment.mby  = options.userId;
        payment.mdtm = new Date();
      }
      // Forensic hooks
      const uid = (options && options.userId) ? options.userId : 1;
      const numericId = typeof uid === 'string'
        ? (uid.match(/\d+/) ? parseInt(uid.match(/\d+/)[0]) : 1)
        : uid;
      payment.entered_by = numericId;
      payment.entered_on = new Date();
      if (!payment.status) payment.status = 'OPEN';
    },
    beforeUpdate: (payment, options) => {
      // Legacy hooks
      if (options && options.userId) {
        payment.mby  = options.userId;
        payment.mdtm = new Date();
      }
      // Forensic hooks
      if (options && options.userId) {
        const uid = options.userId;
        const numericId = typeof uid === 'string'
          ? (uid.match(/\d+/) ? parseInt(uid.match(/\d+/)[0]) : 1)
          : uid;
        payment.modified_by = numericId;
        payment.modified_on = new Date();
      }
    }
  },
  indexes: [
    {
      name: 'idx_py_entry_no',
      fields: ['py_entry_no']
    },
    {
      name: 'idx_py_date',
      fields: ['py_date']
    },
    {
      name: 'idx_py_customer_phone',
      fields: ['py_customer_phone']
    },
    {
      name: 'idx_py_created_by',
      fields: ['py_created_by']
    },
    {
      name: 'idx_py_status',
      fields: ['py_status']
    }
  ]
});

// Define associations
Payment.associate = function(models) {
  Payment.belongsTo(models.User, {
    foreignKey: 'py_created_by',
    targetKey: 'us_usid',
    as: 'creator'
  });
  
  // Associate with Customer via py_cusid
  Payment.belongsTo(models.CustomerTVL || models.Customer, {
    foreignKey: 'py_cusid',
    targetKey: 'cu_cusid',
    as: 'customer'
  });
};

module.exports = Payment;
