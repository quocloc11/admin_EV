import TransactionReport from './TransactionReport';

export default function Billing(props) {
  return <TransactionReport {...props} title="Thống kê doanh thu" showRevenue />;
}
