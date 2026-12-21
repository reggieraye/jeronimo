import { SPONSOR } from '../../../shared/sponsorship';
import { Logotype } from '../parts/Logotype';

/** Shown once, when the free period is over, to a learner who relied on it. */
export function FreePeriodOver({ spent, onSettings, onLater }: { spent: number; onSettings: () => void; onLater: () => void }) {
  return (
    <div className="theme">
      <div className="page">
        <div className="page-top">
          <Logotype />
        </div>
        <div className="page-center">
          <div className="column">
            <h1 className="t-section-title">The Free Period Is Over</h1>
            <p className="t-body">
              {SPONSOR} has paid for all your services to date out of pocket, to the tune of ${spent.toFixed(2)}. The good news is that, due to Jeronimo’s privacy protections, he doesn’t know who
              you are.
            </p>
            <p className="t-body">
              Should you wish to carry on in the app, and we very much hope you do, there’s just one thing required of you. Jeronimo uses four outside services, and each needs a key of your own.
              Settings has a link to the page where each key is made. Paste the keys in, and everything works as before. Your reviews, readings, and finished work stay open without them.
            </p>
            <div className="footer">
              <button className="quiet" onClick={onLater}>
                Not now
              </button>
              <button className="action" onClick={onSettings}>
                Open Settings
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
