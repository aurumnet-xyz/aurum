import RepoIde from './repo/repo-ide';

/* ============================================================
 * SectionS05IdeSection — "This is the actual repo."
 * ============================================================ */
export default function SectionS05IdeSection() {
  return (
    <div id="the-repo" data-page-builder-section="ideSection" className="bg-off-white py-72 text-black [--repo-distance:60svh] motion-safe:-scroll-mt-72 lg:py-80 lg:motion-safe:-scroll-mt-80">
      <RepoIde />
    </div>
  );
}
