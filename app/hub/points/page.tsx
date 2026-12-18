import { PointsBoard } from '@/components/hub/points-board';

export const metadata = { title: 'Points & Groves' };

export default function PointsPage() {
  return (
    <>
      <h1>Points &amp; Groves</h1>
      <p className="hub-lede">Creators earn one point per other person, per agent, per day, counted from everyone’s public run logs, so anyone can check the leaderboard. Groves are teams of creators with a combined score.</p>
      <PointsBoard />
    </>
  );
}
