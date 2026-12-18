import { AgentsStudio } from '@/components/hub/agents-studio';

export const metadata = { title: 'Launch an agent' };

export default function AgentsPage() {
  return (
    <>
      <h1>Launch an agent</h1>
      <p className="hub-lede">Describe a job, give it a face, a brain and a daily limit, then run it. Save it to your account, and publish it so anyone can run it on their own AI account.</p>
      <AgentsStudio />
    </>
  );
}
