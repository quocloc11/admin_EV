export function overloadTestStatus(alert, now = Date.now()) {
  if (alert.testStatus === 'confirmed') return 'Đã xác nhận relay ngắt';
  if (alert.testStatus === 'ended_other') return 'Phiên kết thúc vì lý do khác';
  return now - Date.parse(alert.createdAt) >= 30000
    ? 'Chưa xác nhận sau 30 giây' : 'Chờ thiết bị xác nhận';
}
