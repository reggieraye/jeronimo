// Until this moment the app's originator pays for every learner's use of the
// outside services, through a relay. The relay carries the same date.

export const SPONSOR = 'Reggie Raye';
export const SPONSORSHIP_ENDS = new Date('2027-02-01T05:00:00Z');
/** The day before, as it is written for a learner anywhere. */
export const SPONSORSHIP_LAST_DAY = 'January 31, 2027';

/** Where a learner without keys stands. */
export interface Sponsorship {
  /** True while the learner has no key of their own for at least one service. */
  relying: boolean;
  ended: boolean;
  /** Dollars the sponsor has paid for this learner. */
  spent: number;
  /** True once the learner has read the notice that the free period is over. */
  told: boolean;
}
