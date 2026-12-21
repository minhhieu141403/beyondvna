const router = require('express').Router();
const db = require('../../shared/db');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM addresses ORDER BY name').all()
    .map(r => ({ id: r.id, name: r.name, districts: JSON.parse(r.districts) })));
});

module.exports = router;
