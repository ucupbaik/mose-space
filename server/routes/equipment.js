const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

// GET /api/equipment - Query master equipment (5,906 audited records)
router.get('/', (req, res) => {
  const { category, sub_category, search, needs_review, source_sheet, limit = 50, offset = 0 } = req.query;

  let query = 'SELECT * FROM equipment_models WHERE 1=1';
  const params = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  if (sub_category) {
    query += ' AND sub_category = ?';
    params.push(sub_category);
  }
  if (source_sheet) {
    query += ' AND source_sheet = ?';
    params.push(source_sheet);
  }
  if (typeof needs_review !== 'undefined' && needs_review !== '') {
    query += ' AND needs_review = ?';
    params.push(Number(needs_review));
  }
  if (search) {
    query += ' AND (brand_name LIKE ? OR model_name LIKE ? OR type_kategori LIKE ? OR source_id LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }

  query += ' ORDER BY needs_review DESC, brand_name ASC, model_name ASC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const items = db.prepare(query).all(...params);

  // Formatted with raw_source parsed
  const formatted = items.map(item => {
    let specs = {};
    try { specs = JSON.parse(item.raw_source || item.specifications || '{}'); } catch(e){}
    return {
      ...item,
      id: item.id,
      merk_name: item.brand_name,
      specifications: specs,
      needs_review: Boolean(item.needs_review)
    };
  });

  const total = db.prepare('SELECT count(*) as total FROM equipment_models').get().total;
  const reviewCount = db.prepare('SELECT count(*) as count FROM equipment_models WHERE needs_review = 1').get().count;

  res.json({
    items: formatted,
    count: items.length,
    total,
    needs_review_total: reviewCount
  });
});

// GET /api/equipment/import-batches - View audit import batches
router.get('/import-batches', (req, res) => {
  const batches = db.prepare('SELECT * FROM equipment_import_batches ORDER BY created_at DESC').all();
  res.json({ batches });
});

// GET /api/equipment/summary - Category breakdown summary
router.get('/summary', (req, res) => {
  const breakdown = db.prepare(`
    SELECT source_sheet, category, count(*) as count, 
           sum(case when needs_review = 1 then 1 else 0 end) as review_count
    FROM equipment_models
    GROUP BY source_sheet, category
    ORDER BY count DESC
  `).all();

  const total = db.prepare('SELECT count(*) as total FROM equipment_models').get().total;
  const totalReview = db.prepare('SELECT count(*) as total FROM equipment_models WHERE needs_review = 1').get().total;

  res.json({
    total,
    needs_review_total: totalReview,
    categories: breakdown
  });
});

// PUT /api/equipment/:id/review - Admin resolve review status
router.put('/:id/review', (req, res) => {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya Admin yang dapat memvalidasi data inventaris' });
  }

  const { id } = req.params;
  const { notes, unit_rental_price } = req.body;

  db.prepare(`
    UPDATE equipment_models 
    SET needs_review = 0,
        notes = COALESCE(?, notes),
        unit_rental_price = COALESCE(?, unit_rental_price),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(notes, unit_rental_price, id);

  logAudit(user.id, user.name, 'RESOLVE_EQUIPMENT_REVIEW', 'EQUIPMENT', `Resolved review queue for ${id}`);
  res.json({ success: true, message: `Status review item ${id} berhasil disetujui` });
});

module.exports = router;
