const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

// GET /api/customers - List customers
router.get('/', (req, res) => {
  const customers = db.prepare('SELECT * FROM customers WHERE is_active = 1 ORDER BY company_name ASC').all();
  res.json({ customers });
});

// POST /api/customers - Create customer (Admin only)
router.post('/', (req, res) => {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya Admin yang berwenang menambah data pelanggan global' });
  }

  const { company_name, contact_name, email, phone, billing_email, address, notes } = req.body;
  if (!company_name || !contact_name) {
    return res.status(400).json({ error: 'Nama Perusahaan dan Nama Kontak wajib diisi' });
  }

  const id = 'cust_' + Date.now().toString(36);
  const customer_code = 'CUST-' + Math.floor(1000 + Math.random() * 9000);

  db.prepare(`
    INSERT INTO customers (id, customer_code, company_name, contact_name, email, phone, billing_email, address, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, customer_code, company_name, contact_name, email || '', phone || '', billing_email || '', address || '', notes || '');

  logAudit(user.id, user.full_name || user.name, 'CREATE_CUSTOMER', 'CUSTOMERS', `Created customer: ${company_name} (${customer_code})`);

  res.status(201).json({ success: true, id, customer_code, message: 'Pelanggan berhasil ditambahkan' });
});

// PUT /api/customers/:id - Update customer
router.put('/:id', (req, res) => {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya Admin yang berwenang mengubah data pelanggan' });
  }

  const { id } = req.params;
  const { company_name, contact_name, email, phone, billing_email, address, notes } = req.body;

  db.prepare(`
    UPDATE customers
    SET company_name = COALESCE(?, company_name),
        contact_name = COALESCE(?, contact_name),
        email = COALESCE(?, email),
        phone = COALESCE(?, phone),
        billing_email = COALESCE(?, billing_email),
        address = COALESCE(?, address),
        notes = COALESCE(?, notes),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(company_name, contact_name, email, phone, billing_email, address, notes, id);

  logAudit(user.id, user.full_name || user.name, 'UPDATE_CUSTOMER', 'CUSTOMERS', `Updated customer ${id}`);

  res.json({ success: true, message: 'Data pelanggan berhasil diperbarui' });
});

// DELETE /api/customers/:id - Soft-delete customer
router.delete('/:id', (req, res) => {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya Admin yang berwenang menghapus pelanggan' });
  }

  const { id } = req.params;
  db.prepare('UPDATE customers SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
  logAudit(user.id, user.full_name || user.name, 'DELETE_CUSTOMER', 'CUSTOMERS', `Deactivated customer ${id}`);

  res.json({ success: true, message: 'Pelanggan berhasil dinonaktifkan' });
});

module.exports = router;
