const { DataTypes } = require('sequelize');
const { sequelize } = require('./baseModel');

const CreditNote = sequelize.define('cnCreditNote', {
  cn_id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
    allowNull: false
  },
  cn_entry_no: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true
  },
  cn_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  cn_customer_id: {
    type: DataTypes.STRING(15),
    allowNull: true
  },
  cn_customer_name: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  cn_customer_phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  cn_bill_no: {
    type: DataTypes.STRING(30),
    allowNull: true
  },
  cn_amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  cn_reason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  cn_created_by: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  cn_created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'cnCreditNote',
  timestamps: false
});

module.exports = CreditNote;
