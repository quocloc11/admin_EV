import { useMonitor } from '../services/useMonitor';
import { AlertList } from './AlertList';

export default function ErrorLogs({ token, onUnauthorized }) {
  const alerts = useMonitor('/admin/alerts', token, onUnauthorized);
  return <section className="space-y-4 p-8">
    <h1 className="text-2xl font-bold">Cảnh báo thiết bị</h1><AlertList alerts={alerts} />
  </section>;
}
