const express = require('express');
const { nanoid } = require('nanoid');
const pool = require('../config/database');
const authMiddleware = require('../middlewares/auth');

const router = express.Router();

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { user_id, job_id, status } = req.body;
    const id = `application-${nanoid(16)}`;
    await pool.query(
      'INSERT INTO applications (id, user_id, job_id, status) VALUES ($1, $2, $3, $4)',
      [id, user_id, job_id, status || 'pending']
    );
    return res.status(201).json({ status: 'success', data: { id } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM applications ORDER BY created_at DESC');
    return res.status(200).json({ status: 'success', data: { applications: result.rows } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.get('/user/:userId', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM applications WHERE user_id = $1 ORDER BY created_at DESC', [req.params.userId]);
    return res.status(200).json({ status: 'success', data: { applications: result.rows } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.get('/job/:jobId', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM applications WHERE job_id = $1 ORDER BY created_at DESC', [req.params.jobId]);
    return res.status(200).json({ status: 'success', data: { applications: result.rows } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM applications WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'failed', message: 'Application not found' });
    }
    return res.status(200).json({ status: 'success', data: result.rows[0] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE applications SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id',
      [req.body.status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'failed', message: 'Application not found' });
    }
    return res.status(200).json({ status: 'success', message: 'Application updated successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM applications WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'failed', message: 'Application not found' });
    }
    return res.status(200).json({ status: 'success', message: 'Application deleted successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'failed', message: 'Internal server error' });
  }
});

module.exports = router;
