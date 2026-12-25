const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// Fixed queries only; no user input is placed in the SQL
const queries = {
  updates: `SELECT to_char(published_date, 'FMDD Mon YYYY') AS date, location, category, title, summary
            FROM construction_updates ORDER BY published_date DESC, id DESC`,
  disruptions: `SELECT status, type, location,
            to_char(start_date, 'FMDD Mon YYYY') || ' – ' || to_char(end_date, 'FMDD Mon YYYY') AS dates,
            impact, alternate FROM disruptions ORDER BY start_date, id`,
  guides: `SELECT type, area, title, summary FROM access_guides ORDER BY id`
};

Object.entries(queries).forEach(([name, sql]) => {
  router.get(`/${name}`, async (req, res) => {
    const result = await pool.query(sql);
    res.json({ success: true, data: result.rows });
  });
});

module.exports = router;
