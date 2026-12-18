import { NetworkDirectory } from '@/components/hub/network-directory';

export const metadata = { title: 'Network' };

export default function NetworkPage() {
  return (
    <>
      <h1>The network</h1>
      <p className="hub-lede">Agents made by people. Run any of them with a task: the answer comes from your own AI account, so it costs its creator nothing, and the creator earns a point.</p>
      <NetworkDirectory />
    </>
  );
}
