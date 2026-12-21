// Chuyển dòng CSDL sang đối tượng JSON dùng chung cho cửa hàng và quản trị
const STATUS = ['new', 'proc', 'ship', 'done', 'cancel'];

const productFromRow = r => ({
  id: r.id, name: r.name, price: r.price, category: r.category, shape: r.shape,
  description: r.description, specs: r.specs, order: r.ord,
  featured: !!r.featured, personalisation: !!r.personalisation,
  colors: JSON.parse(r.colors), images: JSON.parse(r.images),
  design: JSON.parse(r.design || '{}')
});
const orderFromRow = r => ({
  id: r.id, userId: r.user_id, createdAt: r.created_at, status: r.status, customer: JSON.parse(r.customer),
  note: r.note, payment: r.payment, items: JSON.parse(r.items),
  subtotal: r.subtotal, discount: r.discount, total: r.total
});
const designFromRow = r => ({
  id: r.id, userId: r.user_id, createdAt: r.created_at, status: r.status, product: r.product, productName: r.product_name,
  qty: r.qty, unitPrice: r.unit_price, total: r.unit_price * r.qty, customer: JSON.parse(r.customer), note: r.note, color: r.color || ''
});

module.exports = { STATUS, productFromRow, orderFromRow, designFromRow };
