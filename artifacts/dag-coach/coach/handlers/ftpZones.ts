import { sanitiseFTP, wattsForZone, ZONES } from '../../constants/ftpZones';
import type { CoachHandler } from '../types';

export const handleFtpZones: CoachHandler = (ctx, _message) => {
  const ftpNum = sanitiseFTP(ctx.profile?.ftp);
  const z1 = wattsForZone(ZONES[0], ftpNum);
  const z2 = wattsForZone(ZONES[1], ftpNum);
  const z3 = wattsForZone(ZONES[2], ftpNum);
  const z4 = wattsForZone(ZONES[3], ftpNum);
  const z5 = wattsForZone(ZONES[4], ftpNum);

  return [
    `⚡ YOUR TRAINING ZONES — FTP: ${ftpNum}w`,
    '',
    `Z1 Recovery:   ${z1.lo}–${z1.hi}w  — active recovery, flush the legs`,
    `Z2 Endurance:  ${z2.lo}–${z2.hi}w  — aerobic base, the bulk of your training`,
    `Z3 Tempo:      ${z3.lo}–${z3.hi}w  — comfortably hard, lactate threshold`,
    `Z4 Threshold:  ${z4.lo}–${z4.hi}w  — FTP zone, where real fitness is forged`,
    `Z5 VO2max:     ${z5.lo}–${z5.hi}w  — aerobic ceiling, short all-out intervals`,
    '',
    'To retest: 20-min warm-up, then hold the highest average power you can sustain for 20 minutes. Multiply by 0.95 = your new FTP. Update in Settings → Update Profile and I\'ll rebuild your plan immediately.',
  ].join('\n');
};
