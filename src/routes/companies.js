const express = require('express');
const { nanoid } = require('nanoid');
const pool = require('../config/database');
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { CompanyPayloadSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM companies ORDER BY created_at DESC');
    return res.status(200).json({
      status: 'success',
      data: { companies: result.rows },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM companies WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'failed', message: 'Company not found' });
    }
    return res.status(200).json({ status: 'success', data: result.rows[0] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.post('/', authMiddleware, validate(CompanyPayloadSchema), async (req, res) => {
  try {
    const { name, location, description } = req.body;
    const id = `company-${nanoid(16)}`;
    await pool.query(
      'INSERT INTO companies (id, name, location, description) VALUES ($1, $2, $3, $4)',
      [id, name, location, description || null]
    );
    return res.status(201).json({ status: 'success', data: { id } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location, description } = req.body;

    const existing = await pool.query('SELECT id FROM companies WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ status: 'failed', message: 'Company not found' });
    }

    const fields = [];
    const values = [];
    let idx = 1;

    if (name !== undefined) { fields.push(`name = $${idx++}`); values.push(name); }
    if (location !== undefined) { fields.push(`location = $${idx++}`); values.push(location); }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
    fields.push(`updated_at = CURRENT_TIMESTAMP`);

    if (values.length > 0) {
      values.push(id);
      await pool.query(`UPDATE companies SET ${fields.join(', ')} WHERE id = $${idx}`, values);
    }

    return res.status(200).json({ status: 'success', message: 'Company updated successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM companies WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'failed', message: 'Company not found' });
    }
    return res.status(200).json({ status: 'success', message: 'Company deleted successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

module.exports = router;
