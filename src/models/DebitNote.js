const { DataTypes } = require('sequelize');
const { sequelize } = require('./baseModel');

const DebitNote = sequelize.define('dnDebitNote', {
  dn_id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
    allowNull: false
  },
  dn_entry_no: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true
  },
  dn_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  dn_customer_id: {
    type: DataTypes.STRING(15),
    allowNull: true
  },
  dn_customer_name: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  dn_customer_phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  dn_bill_no: {
    type: DataTypes.STRING(30),
    allowNull: true
  },
  dn_amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  dn_reason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  dn_created_by: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  dn_created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'dnDebitNote',
  timestamps: false
});

module.exports = DebitNote;
