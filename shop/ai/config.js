// Giới hạn chi phí cho nút "Làm nét bằng AI". Sửa số ở đây là xong.
module.exports = {
  perIpPerDay: 2,        // mỗi khách (theo địa chỉ mạng) tối đa bao nhiêu lần mỗi ngày
  globalPerDay: 15,      // tổng số lần cả shop mỗi ngày
  globalPerMonth: 150,   // tổng số lần cả shop mỗi tháng (chi phí tối đa ≈ số lần × giá mỗi ảnh)
  model: process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b',
  maxImageBytes: 3 * 1024 * 1024,
  usageFile: __dirname + '/usage.json'
};
