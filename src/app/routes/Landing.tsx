import { Link } from 'react-router-dom';
import { Nav } from '../components/Nav';
import { Seal } from '../components/Seal';

export default function Landing() {
  return (
    <>
      <Nav>
        <Link to="/v/demo" className="text-link">Demo</Link>
        <Link to="/new" className="stamp-btn stamp-btn--stamp stamp-anchor">Start a circle</Link>
      </Nav>
      <main>
        <section className="hero shell">
          <div className="hero-copy">
            <p className="micro">Ajo · Esusu · Adashe</p>
            <h1 className="serif hero-title">The ajo book that can&apos;t be quietly edited.</h1>
            <p className="hero-lede">
              Iwe reads your transfer receipts, gets both sides to confirm every entry, and seals the record.
              No money passes through us.
            </p>
            <p className="hero-diff mono">
              Other ajo apps ask you to type the book. Iwe reads the evidence - and the receiver confirms it.
            </p>
            <div className="hero-actions">
              <Link to="/demo" className="stamp-btn stamp-btn--stamp stamp-anchor">Open the live demo</Link>
              <Link to="/v/demo" className="text-link">See the public record →</Link>
            </div>
            <p className="hero-note mono">Zura Hack: Beta Edition · Fintech &amp; payments</p>
          </div>

          <div className="hero-artifact" aria-hidden="true">
            <div className="artifact-sheet">
              <div className="artifact-head mono">
                <span>ROUND 3 · DEC 2026</span>
                <span>AMINA COLLECTS</span>
              </div>
              <div className="artifact-row mono"><span>04 Oct</span><span>Tunde A.</span><span>₦20,000</span><span className="stamp-mark stamp-mark--brass">paid</span></div>
              <div className="artifact-row mono"><span>05 Oct</span><span>Ngozi O.</span><span>₦20,000</span><span className="stamp-mark stamp-mark--brass">paid</span></div>
              <div className="artifact-row mono"><span>06 Oct</span><span>Musa I.</span><span>₦20,000</span><span className="stamp-mark stamp-mark--oxblood">failed</span></div>
              <div className="artifact-row mono"><span>09 Oct</span><span>Fatima Y.</span><span>₦20,000</span><span className="stamp-mark">pending</span></div>
              <div className="artifact-total mono"><span>received</span><span>₦60,000 / ₦120,000</span></div>
              <span className="stamp-mark stamp-mark--brass artifact-stamp">confirmed</span>
            </div>
            <div className="artifact-seal">
              <Seal valid length={39} compact />
            </div>
          </div>
        </section>

        <section className="how shell">
          <h2 className="micro">How it works</h2>
          <ol className="how-grid">
            <li>
              <span className="how-num mono">01</span>
              <h3 className="serif">Drop the evidence</h3>
              <p>Paste the group chat or upload the transfer receipts. The book reads them into entries.</p>
            </li>
            <li>
              <span className="how-num mono">02</span>
              <h3 className="serif">Confirm both sides</h3>
              <p>The person collecting the pot confirms what arrived. Nobody confirms their own payment.</p>
            </li>
            <li>
              <span className="how-num mono">03</span>
              <h3 className="serif">Seal the round</h3>
              <p>Every entry is chained and hashed. Share the public record; anyone can verify it offline.</p>
            </li>
          </ol>
        </section>

        <section className="why shell">
          <h2 className="micro">Why Iwe, and not another ajo app</h2>
          <ol className="why-grid">
            <li>
              <span className="why-old mono">A book one person types</span>
              <span className="why-new serif">Read from the evidence</span>
              <p>The receipts and the chat already exist. Iwe reads them instead of asking you to retype the month.</p>
            </li>
            <li>
              <span className="why-old mono">An admin approves</span>
              <span className="why-new serif">The receiver confirms</span>
              <p>The member collecting the pot says what actually arrived. Nobody confirms their own payment.</p>
            </li>
            <li>
              <span className="why-old mono">A notebook can be edited</span>
              <span className="why-new serif">The seal shows if it was</span>
              <p>Every entry is chained. Export the proof and recompute it yourself - no need to trust Iwe.</p>
            </li>
          </ol>
        </section>

        <section className="proof-strip">
          <div className="shell proof-strip-inner mono">
            <span>No money passes through Iwe.</span>
            <span>Every entry has its receipt.</span>
            <span>Anyone can verify the book.</span>
          </div>
        </section>

        <footer className="landing-footer shell">
          <p className="micro">Built for Zura Hack: Beta Edition · Ilorin, Nigeria</p>
          <p className="mono">Iwe keeps the record, not the pot.</p>
        </footer>
      </main>
    </>
  );
}
