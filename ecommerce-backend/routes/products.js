import express from 'express';
import { Product } from '../models/Product.js';
import { searchCatalog } from '../../shared/catalogMatching.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const search = req.query.search;

  const catalog = await Product.findAll();
  const products = search ? searchCatalog(catalog, search) : catalog;

  res.json(products);
});

export default router;
