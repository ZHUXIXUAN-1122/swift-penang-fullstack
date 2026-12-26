const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// Public counts for the home page
router.get('/', async (req, res) => {
  const result = await pool.query(
    `SELECT (SELECT COUNT(*) FROM construction_updates)::int AS updates,
            (SELECT COUNT(*) FROM disruptions WHERE status = 'Active')::int AS "activeDisruptions",
            (SELECT COUNT(*) FROM access_guides)::int AS guides`);
  res.json({ success: true, data: result.rows[0] });
});

module.exports = router;
